// Gobble Run — keyboard and mouse state. The world reads a plain intent object each step:
// run faster or slower, duck (and hide), jump pressed this instant, dash held.

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.duck = false;
    this.jumpQueued = false;
    this.clicked = false;
    this.anyKey = false;

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.anyKey = true;
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': this.left = true; e.preventDefault(); break;
        case 'ArrowRight': case 'KeyD': this.right = true; e.preventDefault(); break;
        case 'ArrowDown': case 'KeyS': this.duck = true; e.preventDefault(); break;
        case 'ArrowUp': case 'KeyW': case 'Space': this.jumpQueued = true; e.preventDefault(); break;
        case 'Enter': this.clicked = true; break;
        default: break;
      }
    });
    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': this.left = false; break;
        case 'ArrowRight': case 'KeyD': this.right = false; break;
        case 'ArrowDown': case 'KeyS': this.duck = false; break;
        default: break;
      }
    });
    canvas.addEventListener('pointerdown', () => { this.clicked = true; this.anyKey = true; });
  }

  /** The intent for one fixed step; consumes the queued jump and click. */
  read() {
    const intent = {
      left: this.left,
      right: this.right,
      duck: this.duck,
      jump: this.jumpQueued,
      clicked: this.clicked,
    };
    this.jumpQueued = false;
    this.clicked = false;
    return intent;
  }

  /** Peek without consuming (menus look at clicks between steps). */
  peekClicked() {
    return this.clicked;
  }

  clearClick() {
    this.clicked = false;
  }
}
