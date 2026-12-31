// Shift, Ctrl, Alt, Pause, CapsLock, Meta
/**
 * disableHoverHOC as a reactive controller: `disabledHover` turns on when a key is pressed (keyboard navigation)
 * and off when the mouse moves, so the hover highlight does not compete with the keyboard focus.
 */
export default class DisableHoverController {
  disabledHover = false;

  constructor(host) {
    this.host = host;
    host.addController(this);
  }

  hostConnected() {
    document.addEventListener('mousemove', this);
    document.addEventListener('keydown', this, true);
  }

  hostDisconnected() {
    document.removeEventListener('mousemove', this);
    document.removeEventListener('keydown', this, true);
  }

  handleEvent(event) {
    switch (event.type) {
      case 'mousemove':
        this.handleMouseMove(event);
        break;
      case 'keydown':
        this.handleKeyDown(event);
        break;
      default:
    }
  }

  handleMouseMove() {
    if (this.disabledHover) {
      this.disabledHover = false;
      this.host.requestUpdate();
    }
  }

  handleKeyDown(event) {
    if (!this.disabledHover && !['Shift', 'Control', 'Alt', 'Pause', 'CapsLock', 'Meta'].includes(event.key)) {
      this.disabledHover = true;
      this.host.requestUpdate();
    }
  }
}
