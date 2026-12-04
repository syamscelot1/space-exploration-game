// STARFALL FRONTIER — input.js
// One job: keyboard + mouse state, edge-triggered presses, and the
// "pressed this frame" helpers the game loop consumes.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed since last consume()
    this.mouseDown = false;
    this.mousePressed = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.pressed.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousedown', (e) => {
      this.mouseDown = true;
      this.mousePressed = true;
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });
  }

  down(code) { return this.keys.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  thrusting() { return this.down('KeyW') || this.down('ArrowUp'); }
  braking() { return this.down('KeyS') || this.down('ArrowDown'); }
  turningLeft() { return this.down('KeyA') || this.down('ArrowLeft'); }
  turningRight() { return this.down('KeyD') || this.down('ArrowRight'); }
  interacting() { return this.down('KeyE'); }

  /** Call once per frame after the game has read the presses. */
  consume() {
    this.pressed.clear();
    this.mousePressed = false;
  }
}
