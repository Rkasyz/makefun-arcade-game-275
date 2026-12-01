// Game state and rules: scoring, combo chain, lives, waves, dash, collisions.
// No drawing here — render.js owns the picture, world.js owns the truth.
import { PLAYER, SCORE, VIEW, waveTuning } from './config.js';
import { mulberry32, range } from './random.js';
import { SPAWNERS, isCollectible, isHazard, pickSpawnKind, updateEntity } from './entities.js';

export class World {
  constructor(sound) {
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.state = 'title';            // title | playing | paused | over
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.entities = [];
    this.popups = [];                // floating score text
    this.time = 0;
    this.spawnTimer = 0.6;
    this.spawnedThisWave = 0;
    this.resolvedThisWave = 0;
    this.waveBanner = 0;             // seconds left showing "WAVE N"
    this.collected = 0;
    this.dashKills = 0;
    this.player = {
      x: VIEW.width / 2, y: VIEW.height - 110,
      vx: 0, vy: 0, dash: 0, dashCooldown: 0, invuln: 0, trail: [],
    };
    this.rng = mulberry32((Math.random() * 0xffffffff) >>> 0);
    this.tuning = waveTuning(1);
  }

  get multiplier() {
    return Math.min(SCORE.comboMaxMult, 1 + Math.floor(this.combo / SCORE.comboStep));
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.waveBanner = 2.2;
    this.sound.ensure();
    this.sound.musicOn = true;
    this.sound.start();
  }

  togglePause() {
    if (this.state === 'playing') { this.state = 'paused'; this.sound.musicOn = false; }
    else if (this.state === 'paused') { this.state = 'playing'; this.sound.musicOn = true; }
  }

  addPopup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 1.1 });
  }

  addScore(points, x, y, label) {
    this.score += points;
    this.addPopup(x, y, label || `+${points}`, '#ffe9a8');
  }

  collect(e) {
    this.collected += 1;
    if (e.kind === 'mote') {
      this.combo += 1;
      this.comboTimer = SCORE.comboWindow;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const pts = SCORE.mote * this.multiplier;
      this.addScore(pts, e.x, e.y);
      this.sound.collect(this.combo);
    } else if (e.kind === 'shard') {
      this.combo += 2;
      this.comboTimer = SCORE.comboWindow;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.addScore(SCORE.shard, e.x, e.y, `+${SCORE.shard} SHARD`);
      this.sound.shard();
    } else if (e.kind === 'star') {
      this.addScore(SCORE.star, e.x, e.y, `+${SCORE.star} STAR`);
      if (this.lives < PLAYER.maxLives) {
        this.lives += 1;
        this.addPopup(e.x, e.y + 22, '+1 LIFE', '#7dffb0');
      }
      this.sound.star();
    }
  }

  breakCombo(reason) {
    if (this.combo >= SCORE.comboStep) {
      this.addPopup(this.player.x, this.player.y - 34, 'COMBO LOST', '#ff8ba0');
    }
    this.combo = 0;
    this.comboTimer = 0;
  }

  loseLife(e) {
    if (this.player.invuln > 0 || this.state !== 'playing') return;
    this.lives -= 1;
    this.breakCombo('hit');
    this.player.invuln = PLAYER.hitInvuln;
    this.sound.hit();
    this.addPopup(this.player.x, this.player.y - 34, 'HIT!', '#ff5c7a');
    if (e) e.dead = true;
    if (this.lives <= 0) this.gameOver();
  }

  gameOver() {
    this.state = 'over';
    this.sound.musicOn = false;
    this.sound.gameOver();
  }

  dashKill(e) {
    this.dashKills += 1;
    e.dead = true;
    this.addScore(SCORE.dashKill, e.x, e.y, `RISK +${SCORE.dashKill}`);
    this.sound.dashKill();
  }

  nextWave() {
    const bonus = SCORE.waveBonus * this.wave;
    this.addScore(bonus, VIEW.width / 2, VIEW.height / 2 - 40, `WAVE ${this.wave} CLEAR +${bonus}`);
    this.wave += 1;
    this.tuning = waveTuning(this.wave);
    this.spawnedThisWave = 0;
    this.resolvedThisWave = 0;
    this.spawnTimer = 0.8;
    this.waveBanner = 2.2;
    this.sound.waveClear();
  }

  tryDash() {
    const p = this.player;
    if (this.state !== 'playing' || p.dashCooldown > 0 || p.dash > 0) return;
    p.dash = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
  }

  spawnOne() {
    const kind = pickSpawnKind(this.rng, this.tuning);
    const maker = SPAWNERS[kind];
    this.entities.push(maker(this.rng, this.tuning.speed));
    this.spawnedThisWave += 1;
  }

  update(dt, input) {
    if (this.state !== 'playing') return;
    this.time += dt;
    this.sound.musicTick(this.time);

    // Combo chain ticks down; letting it lapse ends the chain quietly.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.waveBanner > 0) this.waveBanner -= dt;
    for (const p of this.popups) { p.y -= 34 * dt; p.life -= dt; }
    this.popups = this.popups.filter((p) => p.life > 0);

    // --- player movement: keys accelerate, mouse steers toward the pointer ---
    const p = this.player;
    const mv = input.moveVector();
    if (mv.x !== 0 || mv.y !== 0) {
      p.vx += mv.x * PLAYER.accel * dt;
      p.vy += mv.y * PLAYER.accel * dt;
    } else if (input.mouse.inside) {
      const dx = input.mouse.x - p.x, dy = input.mouse.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const sp = Math.min(PLAYER.mouseSpeed, dist * 10);
        p.vx += ((dx / dist) * sp - p.vx) * Math.min(1, dt * 12);
        p.vy += ((dy / dist) * sp - p.vy) * Math.min(1, dt * 12);
      }
    }
    const speed = Math.hypot(p.vx, p.vy);
    const cap = p.dash > 0 ? PLAYER.dashSpeed : PLAYER.maxSpeed;
    if (speed > cap) { p.vx = (p.vx / speed) * cap; p.vy = (p.vy / speed) * cap; }
    if (mv.x === 0 && mv.y === 0 && !input.mouse.inside) {
      const d = Math.pow(PLAYER.drag, dt * 60);
      p.vx *= d; p.vy *= d;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(24, Math.min(VIEW.width - 24, p.x));
    p.y = Math.max(VIEW.hudHeight + 24, Math.min(VIEW.height - 24, p.y));
    if (p.dash > 0) p.dash -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    p.trail.unshift({ x: p.x, y: p.y, life: p.dash > 0 ? 0.35 : 0.14 });
    if (p.trail.length > 14) p.trail.pop();
    for (const t of p.trail) t.life -= dt;
    p.trail = p.trail.filter((t) => t.life > 0);

    // --- spawning and wave flow ---
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.spawnedThisWave < this.tuning.budget) {
      this.spawnOne();
      this.spawnTimer = this.tuning.interval * range(this.rng, 0.7, 1.3);
    }
    if (this.spawnedThisWave >= this.tuning.budget && this.entities.length <= 2) {
      this.nextWave();
    }

    // --- entities and collisions ---
    for (const e of this.entities) {
      updateEntity(e, dt);
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      const rr = e.radius + PLAYER.radius - 4;
      if (dx * dx + dy * dy > rr * rr) continue;
      if (isCollectible(e.kind)) {
        e.dead = true;
        this.collect(e);
      } else if (isHazard(e.kind)) {
        if (p.dash > 0) this.dashKill(e);   // dashing through a hazard destroys it
        else this.loseLife(e);
      }
    }
    // A mote that slips past the bottom breaks the combo — the chain has a cost.
    for (const e of this.entities) {
      if (e.dead && e.kind === 'mote' && e.y > VIEW.height + 20 && this.combo > 0) {
        this.breakCombo('missed');
      }
    }
    this.entities = this.entities.filter((e) => !e.dead);
  }

  // Deterministic staged states for screenshots (?shot=start|play|action|end&seed=N).
  // These build the picture directly — no gameplay is simulated to reach them.
  stageShot(kind, seed) {
    const rng = mulberry32(seed || 7);
    this.reset();
    if (kind === 'start') {
      this.state = 'title';
      return;
    }
    if (kind === 'end') {
      this.state = 'over';
      this.score = 18720;
      this.wave = 9;
      this.bestCombo = 31;
      this.collected = 214;
      this.dashKills = 17;
      this.lives = 0;
      this.player.x = VIEW.width / 2 - 40;
      this.player.y = VIEW.height - 200;
      return;
    }
    // play / action: a busy mid-game frame.
    this.state = 'playing';
    this.wave = kind === 'action' ? 7 : 4;
    this.tuning = waveTuning(this.wave);
    this.score = kind === 'action' ? 12450 : 6310;
    this.lives = kind === 'action' ? 2 : 3;
    this.combo = kind === 'action' ? 23 : 11;
    this.comboTimer = 1.8;
    this.bestCombo = 23;
    this.collected = kind === 'action' ? 148 : 76;
    this.player.x = VIEW.width / 2 + 60;
    this.player.y = VIEW.height - 190;
    this.player.vx = 120;
    this.player.dash = kind === 'action' ? 0.1 : 0;
    this.player.dashCooldown = kind === 'action' ? 0.4 : 0;
    const kinds = kind === 'action'
      ? ['mote', 'mote', 'shard', 'spike', 'weaver', 'mote', 'spike', 'star', 'mote', 'weaver', 'shard', 'spike']
      : ['mote', 'mote', 'mote', 'shard', 'spike', 'mote', 'weaver', 'mote'];
    for (const k of kinds) {
      const e = SPAWNERS[k](rng, this.tuning.speed);
      e.x = range(rng, 60, VIEW.width - 60);
      e.y = range(rng, 110, VIEW.height - 120);
      this.entities.push(e);
    }
    this.addPopup(620, 300, `+${SCORE.mote * this.multiplier}`, '#ffe9a8');
    if (kind === 'action') this.addPopup(300, 420, `RISK +${SCORE.dashKill}`, '#7dffb0');
    this.time = 42;
  }
}
