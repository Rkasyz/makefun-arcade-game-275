// Entity factories and movement patterns. Every falling thing in the field is one of
// five kinds, each with its own look, speed and threat — learned in ten seconds,
// mastered over a hundred waves.
import { range } from './random.js';
import { VIEW } from './config.js';

let nextId = 1;

function baseEntity(kind, rng, speedScale) {
  return {
    id: nextId++,
    kind,
    x: range(rng, 40, VIEW.width - 40),
    y: -30,
    vx: 0,
    vy: 0,
    radius: 12,
    rot: range(rng, 0, Math.PI * 2),
    rotSpeed: range(rng, -1.5, 1.5),
    seed: rng(),
    speedScale,
    dead: false,
    age: 0,
  };
}

// Mote: the bread and butter. Drifts down gently, sways, worth chaining.
export function makeMote(rng, speedScale) {
  const e = baseEntity('mote', rng, speedScale);
  e.vy = range(rng, 55, 95) * speedScale;
  e.radius = 11;
  e.sway = range(rng, 18, 42);
  return e;
}

// Ember shard: fast, worth 5x a mote, sine-drifts sideways. Chase it and risk a spike.
export function makeShard(rng, speedScale) {
  const e = baseEntity('shard', rng, speedScale);
  e.vy = range(rng, 170, 240) * speedScale;
  e.radius = 13;
  e.sway = range(rng, 50, 90);
  return e;
}

// Spike: the killer. Slow, heavy, slight sideways wobble. Touch it and lose a life.
export function makeSpike(rng, speedScale) {
  const e = baseEntity('spike', rng, speedScale);
  e.vy = range(rng, 80, 130) * speedScale;
  e.radius = 17;
  e.sway = range(rng, 8, 26);
  return e;
}

// Weaver: unlocks at wave 3. Sweeps across the field in a wide sine — it cuts off
// the escape route you were counting on.
export function makeWeaver(rng, speedScale) {
  const e = baseEntity('weaver', rng, speedScale);
  e.vy = range(rng, 60, 90) * speedScale;
  e.vx = range(rng, 120, 190) * (rng() < 0.5 ? -1 : 1);
  e.radius = 15;
  e.sway = 0;
  return e;
}

// Golden star: rare (wave 2+). Worth 150 points and restores a life, up to the cap.
export function makeStar(rng, speedScale) {
  const e = baseEntity('star', rng, speedScale);
  e.vy = range(rng, 65, 90) * speedScale;
  e.radius = 15;
  e.sway = range(rng, 20, 40);
  return e;
}

export function pickSpawnKind(rng, tuning) {
  const roll = rng();
  if (roll < tuning.starChance) return 'star';
  if (roll < tuning.starChance + tuning.shardChance) return 'shard';
  if (roll < tuning.starChance + tuning.shardChance + tuning.weaverChance) return 'weaver';
  if (roll < tuning.starChance + tuning.shardChance + tuning.weaverChance + tuning.spikeChance) return 'spike';
  return 'mote';
}

export const SPAWNERS = { mote: makeMote, shard: makeShard, spike: makeSpike, weaver: makeWeaver, star: makeStar };

// Advance one entity a frame: fall, sway, spin, bounce weavers off the walls.
export function updateEntity(e, dt) {
  e.age += dt;
  e.rot += e.rotSpeed * dt;
  if (e.kind === 'weaver') {
    e.x += e.vx * dt;
    if (e.x < 30) { e.x = 30; e.vx = Math.abs(e.vx); }
    if (e.x > VIEW.width - 30) { e.x = VIEW.width - 30; e.vx = -Math.abs(e.vx); }
  } else if (e.sway) {
    e.x += Math.sin(e.age * 1.7 + e.seed * 6.28) * e.sway * dt;
  }
  e.y += e.vy * dt;
  if (e.y > VIEW.height + 40) e.dead = true; // fell off the bottom
}

export function isHazard(kind) {
  return kind === 'spike' || kind === 'weaver';
}

export function isCollectible(kind) {
  return kind === 'mote' || kind === 'shard' || kind === 'star';
}
