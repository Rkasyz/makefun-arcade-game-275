// Keyboard + mouse input, translated into canvas coordinates and edge-triggered actions.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 480, y: 500, inside: false, down: false };
    this.pressed = new Set();   // keys pressed since the last consume()
    this.clicked = false;       // mouse click since the last consume()

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('mousemove', (e) => this.trackMouse(e));
    canvas.addEventListener('mouseenter', (e) => { this.mouse.inside = true; this.trackMouse(e); });
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; });
    canvas.addEventListener('mousedown', (e) => {
      this.trackMouse(e);
      this.mouse.down = true;
      this.clicked = true;
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    window.addEventListener('blur', () => this.keys.clear());
  }

  trackMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    this.mouse.y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
  }

  // Movement vector from arrows/WASD, normalized.
  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('a')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('w')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }

  hasMoveKeys() {
    const v = this.moveVector();
    return v.x !== 0 || v.y !== 0;
  }

  // Edge-triggered: true once per physical press, then cleared by consume().
  wasPressed(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  wasClicked() { return this.clicked; }

  consume() {
    this.pressed.clear();
    this.clicked = false;
  }
}
