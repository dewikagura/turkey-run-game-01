// Keyboard and mouse input with edge detection: the game asks each frame
// which keys are held and which were just pressed, so a jump never fires
// twice from one key press and a held key never auto-repeats a dash.
const JUMP_KEYS = ['ArrowUp', 'KeyW', 'Space'];
const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const DASH_KEYS = ['ShiftLeft', 'ShiftRight'];

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    // The snapshot beginFrame() hands to the game each frame. A key or
    // click that lands while the frame is drawing goes into `pressed` /
    // `mouse.clicked` and is picked up by the next frame's snapshot, so a
    // fast tap can never fall between a frame's update and its cleanup.
    this.framePressed = new Set();
    this.frameClicked = false;
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this.anyKeyPressed = false;
    this.onKeyDown = (event) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.pressed.add(event.code);
        this.anyKeyPressed = true;
      }
      this.held.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    this.onMouseMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * this.canvas.width;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * this.canvas.height;
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
    };
    this.onMouseUp = () => {
      this.mouse.down = false;
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
  }

  // Snapshot the presses and clicks that arrived since the last frame,
  // and hand them to the game. Call once per frame, before the game reads
  // its inputs; the live sets keep collecting meanwhile.
  beginFrame() {
    this.framePressed = this.pressed;
    this.pressed = new Set();
    this.frameClicked = this.mouse.clicked;
    this.mouse.clicked = false;
  }

  // Call once per frame, after the game has read the inputs.
  endFrame() {
    this.anyKeyPressed = false;
  }

  has(codes) {
    return codes.some((code) => this.held.has(code));
  }

  wasPressed(codes) {
    return codes.some((code) => this.framePressed.has(code));
  }

  get left() {
    return this.has(LEFT_KEYS);
  }

  get right() {
    return this.has(RIGHT_KEYS);
  }

  get down() {
    return this.has(DOWN_KEYS);
  }

  get jumpHeld() {
    return this.has(JUMP_KEYS);
  }

  get jumpPressed() {
    return this.wasPressed(JUMP_KEYS) || this.frameClicked;
  }

  get dashPressed() {
    return this.wasPressed(DASH_KEYS);
  }

  get startPressed() {
    return this.wasPressed(['Enter', 'Space']) || this.frameClicked;
  }

  get restartPressed() {
    return this.wasPressed(['KeyR', 'Enter', 'Space']) || this.frameClicked;
  }

  // True when the pointer sits inside a canvas rectangle (used for buttons).
  over(rect) {
    return (
      this.mouse.x >= rect.x &&
      this.mouse.x <= rect.x + rect.w &&
      this.mouse.y >= rect.y &&
      this.mouse.y <= rect.y + rect.h
    );
  }

  // True on the frame the pointer clicks inside a canvas rectangle.
  clickedRect(rect) {
    return this.frameClicked && this.over(rect);
  }

  get mutePressed() {
    return this.wasPressed(['KeyM']);
  }

  get pausePressed() {
    return this.wasPressed(['KeyP', 'Escape']);
  }
}
