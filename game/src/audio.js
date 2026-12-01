// Synthesized sound: every effect and the music loop are built with WebAudio,
// so the game ships no audio files at all.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = false;
    this.musicStep = 0;
    this.nextNoteAt = 0;
  }

  // Browsers only allow audio after a user gesture; call from any key/click handler.
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Collect blip climbs in pitch as the combo grows — the chain is audible.
  collect(combo) {
    const base = 520 + Math.min(combo, 24) * 22;
    this.tone(base, 0.09, 'sine', 0.22);
    this.tone(base * 1.5, 0.12, 'sine', 0.12, 0.03);
  }

  shard() {
    this.tone(880, 0.1, 'triangle', 0.22);
    this.tone(1318, 0.16, 'triangle', 0.18, 0.05);
  }

  star() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.2, i * 0.06));
  }

  dashKill() {
    this.tone(300, 0.12, 'square', 0.14, 0, 90);
    this.tone(1200, 0.08, 'sine', 0.14, 0.02);
  }

  hit() {
    this.tone(220, 0.28, 'sawtooth', 0.3, 0, 55);
    this.tone(90, 0.32, 'square', 0.2, 0, 40);
  }

  waveClear() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.2, i * 0.07));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.22, i * 0.16));
  }

  start() {
    [262, 392, 523].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.18, i * 0.05));
  }

  // A quiet 8-step bass loop in A minor pentatonic, scheduled from the game loop.
  musicTick(now) {
    if (!this.ctx || this.muted || !this.musicOn) return;
    if (now < this.nextNoteAt) return;
    const bass = [110, 0, 130.8, 0, 98, 0, 146.8, 164.8];
    const freq = bass[this.musicStep % bass.length];
    if (freq) this.tone(freq, 0.22, 'triangle', 0.07);
    if (this.musicStep % 4 === 0) this.tone(440, 0.05, 'sine', 0.03);
    this.musicStep += 1;
    this.nextNoteAt = now + 0.16;
  }
}
