// Boot and game loop: fixed-step updates, frame-rate-independent rendering,
// title → playing → paused → game over, plus deterministic ?shot= states
// for screenshots (rendered by the game's own code, never a mockup).
import { VIEW } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('game');
const sound = new SoundEngine();
const world = new World(sound);
const renderer = new Renderer(canvas);
const input = new Input(canvas);

// Test/debug handle: the world and its controls, so automated play-tests can
// drive the game (start, move, spawn, force states) without touching the code.
window.__lumen = { world, sound, input };

// Fit the 960x720 stage into the window while keeping its aspect ratio.
function fitStage() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const w = Math.floor(VIEW.width * scale);
  const h = Math.floor(VIEW.height * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
}
window.addEventListener('resize', fitStage);
fitStage();

// Screenshot states: ?shot=start|play|action|end&seed=N renders one staged frame.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  world.stageShot(shot, parseInt(params.get('seed') || '7', 10));
  world.time = shot === 'start' ? 1.2 : 42;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!shot) {
    handleKeys();
    world.update(dt, input);
    input.consume();
    if (world.state === 'title' || world.state === 'over') world.time += dt;
  }
  renderer.render(world);
  requestAnimationFrame(frame);
}

function handleKeys() {
  // Any key or click wakes the audio context (browsers require a gesture).
  if (input.wasPressed('Enter', ' ') || input.wasClicked()) sound.ensure();
  if (world.state === 'title' && (input.wasPressed('Enter', ' ') || input.wasClicked())) {
    world.start();
    return;
  }
  if (world.state === 'over' && input.wasPressed('r', 'R', 'Enter', ' ')) {
    world.start();
    return;
  }
  if (world.state === 'playing' || world.state === 'paused') {
    if (input.wasPressed('p', 'P')) world.togglePause();
    if (input.wasPressed('m', 'M')) sound.toggleMute();
    if (input.wasPressed('r', 'R')) { world.start(); return; }
    if (input.wasPressed(' ') || input.wasClicked()) world.tryDash();
  }
}

requestAnimationFrame(frame);
