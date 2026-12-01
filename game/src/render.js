// Everything the player sees, drawn on one canvas: starfield background, entities,
// the skiff, the HUD (score top-center, lives top-left, wave top-right) and the
// title / pause / game-over screens. No image assets — all art is procedural.
import { COLORS, PLAYER, VIEW } from './config.js';
import { mulberry32, range } from './random.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = this.makeStars();
    this.nebula = this.makeNebula();
  }

  makeStars() {
    const rng = mulberry32(20261201);
    const stars = [];
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: range(rng, 0, VIEW.width), y: range(rng, 0, VIEW.height),
        r: range(rng, 0.6, 2.1), tw: range(rng, 0.5, 2.5), phase: range(rng, 0, 6.28),
      });
    }
    return stars;
  }

  makeNebula() {
    const off = document.createElement('canvas');
    off.width = VIEW.width; off.height = VIEW.height;
    const c = off.getContext('2d');
    const blobs = [
      [220, 180, 260, 'rgba(64, 90, 220, 0.20)'],
      [760, 300, 300, 'rgba(150, 60, 220, 0.14)'],
      [500, 620, 280, 'rgba(30, 160, 190, 0.12)'],
      [120, 560, 200, 'rgba(220, 90, 140, 0.10)'],
    ];
    for (const [x, y, r, color] of blobs) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    return off;
  }

  drawBackground(time) {
    const { ctx } = this;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, COLORS.bgTop);
    g.addColorStop(1, COLORS.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.drawImage(this.nebula, 0, 0);
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.tw + s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe0ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawMote(ctx, e, time) {
    const pulse = 1 + 0.12 * Math.sin(time * 5 + e.seed * 9);
    ctx.save();
    ctx.shadowColor = COLORS.mote; ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.mote;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath();
    ctx.arc(e.x - 3, e.y - 3, e.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawShard(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.rot);
    ctx.shadowColor = COLORS.shard; ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.shard;
    ctx.beginPath();
    ctx.moveTo(0, -e.radius - 3);
    ctx.lineTo(e.radius * 0.62, 0);
    ctx.lineTo(0, e.radius + 3);
    ctx.lineTo(-e.radius * 0.62, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(0, -e.radius * 0.45);
    ctx.lineTo(e.radius * 0.28, 0);
    ctx.lineTo(0, e.radius * 0.45);
    ctx.lineTo(-e.radius * 0.28, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawSpike(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.rot);
    const wobble = 1 + 0.08 * Math.sin(time * 6 + e.seed * 8);
    ctx.shadowColor = COLORS.spike; ctx.shadowBlur = 14;
    ctx.fillStyle = COLORS.spike;
    ctx.beginPath();
    const spikes = 8, r1 = e.radius * wobble, r2 = e.radius * 0.55;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? r1 : r2;
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3d0a14';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8ba0';
    ctx.beginPath();
    ctx.arc(-2, -2, e.radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawWeaver(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = COLORS.weaver; ctx.shadowBlur = 16;
    ctx.strokeStyle = COLORS.weaver;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const r = e.radius;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rr = r + Math.sin(a * 3 + time * 4) * 4;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(194, 107, 255, 0.25)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f0dcff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawStar(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(time * 2 + e.seed * 5) * 0.4);
    ctx.shadowColor = COLORS.star; ctx.shadowBlur = 20;
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    const points = 5, r1 = e.radius + 4, r2 = e.radius * 0.45;
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? r1 : r2;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawEntity(ctx, e, time) {
    if (e.kind === 'mote') this.drawMote(ctx, e, time);
    else if (e.kind === 'shard') this.drawShard(ctx, e);
    else if (e.kind === 'spike') this.drawSpike(ctx, e, time);
    else if (e.kind === 'weaver') this.drawWeaver(ctx, e, time);
    else if (e.kind === 'star') this.drawStar(ctx, e, time);
  }

  drawPlayer(ctx, world, time) {
    const p = world.player;
    // Engine trail, brighter while dashing.
    for (const t of p.trail) {
      ctx.globalAlpha = Math.max(0, t.life) * (p.dash > 0 ? 1.6 : 0.8);
      ctx.fillStyle = p.dash > 0 ? '#bffbff' : COLORS.ship;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 7 * t.life * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(p.x, p.y);
    const angle = Math.atan2(p.vy, p.vx);
    ctx.rotate(Math.abs(p.vx) + Math.abs(p.vy) > 30 ? angle : -Math.PI / 2);
    ctx.shadowColor = COLORS.ship; ctx.shadowBlur = p.dash > 0 ? 26 : 14;
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-13, 12);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-13, -12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.shipCore;
    ctx.beginPath();
    ctx.arc(3, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, world) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px system-ui, sans-serif';
    for (const p of world.popups) {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, world) {
    // Top bar: score centered, lives top-left, wave top-right.
    ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
    ctx.fillStyle = 'rgba(143, 163, 200, 0.5)';
    ctx.fillRect(0, VIEW.hudHeight, VIEW.width, 1);

    // Lives / credits, top-left, as hearts.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('LIVES', 20, 20);
    for (let i = 0; i < PLAYER.maxLives; i++) {
      const x = 26 + i * 26, y = 42;
      ctx.fillStyle = i < world.lives ? '#ff5c7a' : 'rgba(143,163,200,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, y + 5);
      ctx.bezierCurveTo(x - 9, y - 3, x - 5, y - 11, x, y - 4);
      ctx.bezierCurveTo(x + 5, y - 11, x + 9, y - 3, x, y + 5);
      ctx.fill();
    }

    // Score, top-center, big and impossible to miss.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('S C O R E', VIEW.width / 2, 16);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 42);
    if (world.combo >= 2) {
      ctx.fillStyle = world.multiplier > 1 ? '#ffd94a' : COLORS.hudDim;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(`COMBO ${world.combo}  ×${world.multiplier}`, VIEW.width / 2, 60);
    }

    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('WAVE', VIEW.width - 20, 16);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(String(world.wave).padStart(2, '0'), VIEW.width - 20, 40);

    // Dash cooldown, bottom-center — a thin bar that refills.
    const p = world.player;
    const frac = p.dashCooldown > 0 ? 1 - p.dashCooldown / PLAYER.dashCooldown : 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('DASH', VIEW.width / 2, VIEW.height - 26);
    ctx.fillStyle = 'rgba(143,163,200,0.3)';
    ctx.fillRect(VIEW.width / 2 - 50, VIEW.height - 20, 100, 5);
    ctx.fillStyle = frac >= 1 ? COLORS.ship : '#4a7d9e';
    ctx.fillRect(VIEW.width / 2 - 50, VIEW.height - 20, 100 * frac, 5);
  }

  drawBanner(ctx, world) {
    if (world.waveBanner <= 0 || world.state !== 'playing') return;
    const a = Math.min(1, world.waveBanner);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(`WAVE ${world.wave}`, VIEW.width / 2, VIEW.height / 2 - 60);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('collect the motes — dash through the spikes', VIEW.width / 2, VIEW.height / 2 - 24);
    ctx.globalAlpha = 1;
  }

  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('· A R C A D E ·', VIEW.width / 2, 178);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('LUMEN', VIEW.width / 2, 258);
    ctx.fillStyle = COLORS.ship;
    ctx.fillText('HARVEST', VIEW.width / 2, 336);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('Catch the falling light. Dodge the void. Chain the combo.', VIEW.width / 2, 388);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('● mote +10 ×combo    ◆ shard +50    ★ star +150 & +1 life', VIEW.width / 2, 430);
    ctx.fillStyle = '#ff8ba0';
    ctx.fillText('✸ spike & weaver cost a life — dash through them for +25 RISK', VIEW.width / 2, 456);
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('CLICK  or  PRESS ENTER  to play', VIEW.width / 2, 540);
    }
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('MOUSE / ARROWS move · SPACE / CLICK dash · P pause · M sound · R restart', VIEW.width / 2, 600);
    ctx.fillText('3 lives · waves get faster · a mote that escapes breaks your combo', VIEW.width / 2, 624);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('press P to resume', VIEW.width / 2, VIEW.height / 2 + 28);
  }

  drawGameOver(ctx, world) {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5c7a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('GAME OVER', VIEW.width / 2, 238);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('F I N A L   S C O R E', VIEW.width / 2, 300);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 372);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`reached WAVE ${world.wave}  ·  ${world.collected} harvested  ·  best combo ${world.bestCombo}  ·  ${world.dashKills} risk kills`, VIEW.width / 2, 424);
    const blink = Math.floor(world.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = COLORS.hudText;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('PRESS R  to play again', VIEW.width / 2, 500);
    }
  }

  render(world) {
    const { ctx } = this;
    const time = world.time;
    this.drawBackground(time);
    if (world.state !== 'title') {
      for (const e of world.entities) this.drawEntity(ctx, e, time);
      if (world.state !== 'over' || world.lives > 0) this.drawPlayer(ctx, world, time);
      this.drawPopups(ctx, world);
    }
    this.drawHud(ctx, world);
    this.drawBanner(ctx, world);
    if (world.state === 'title') this.drawTitle(ctx, world);
    else if (world.state === 'paused') this.drawPaused(ctx);
    else if (world.state === 'over') this.drawGameOver(ctx, world);
  }
}
