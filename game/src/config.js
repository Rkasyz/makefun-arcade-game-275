// LUMEN HARVEST — tuning constants. One place for every number the game balances on.
export const VIEW = { width: 960, height: 720, hudHeight: 64 };

export const PLAYER = {
  radius: 16,
  accel: 2600,          // px/s^2 while a key is held
  maxSpeed: 420,        // px/s
  mouseSpeed: 1500,     // px/s chase speed toward the pointer
  drag: 0.86,           // per-frame velocity retention when idle (applied per 60fps step)
  dashSpeed: 1050,      // px/s during a dash
  dashTime: 0.18,       // seconds of dash
  dashCooldown: 1.15,   // seconds before the next dash
  dashInvuln: 0.16,     // extra invulnerability after a dash ends
  hitInvuln: 1.4,       // seconds of invulnerability after taking a hit
  startLives: 3,
  maxLives: 5,
};

export const SCORE = {
  mote: 10,             // base points per mote, times the combo multiplier
  shard: 50,            // ember shard, fast and worth chasing
  star: 150,            // rare golden star, also grants a life
  dashKill: 25,         // destroying a hazard with a dash (risk pays)
  waveBonus: 100,       // times the wave just cleared
  comboStep: 8,         // every 8 chained motes raises the multiplier by 1
  comboMaxMult: 5,
  comboWindow: 2.5,     // seconds to keep the chain alive between collects
};

// Spawn pacing per wave: interval shrinks, speed grows, new hazards unlock.
export function waveTuning(wave) {
  return {
    interval: Math.max(0.34, 0.95 - wave * 0.06),
    speed: 1 + (wave - 1) * 0.12,
    budget: 14 + wave * 4,          // entities spawned before the wave can end
    shardChance: Math.min(0.22, 0.06 + wave * 0.015),
    weaverChance: wave >= 3 ? Math.min(0.24, 0.05 + wave * 0.02) : 0,
    spikeChance: Math.min(0.38, 0.16 + wave * 0.02),
    starChance: wave >= 2 ? 0.02 : 0,
  };
}

export const COLORS = {
  bgTop: '#0b1030',
  bgBottom: '#05060f',
  mote: '#ffd94a',
  shard: '#39e6ff',
  star: '#ffe9a8',
  spike: '#ff4d6d',
  weaver: '#c26bff',
  ship: '#7df9ff',
  shipCore: '#ffffff',
  hudText: '#eaf2ff',
  hudDim: '#8fa3c8',
  danger: '#ff5c7a',
  good: '#7dffb0',
};
