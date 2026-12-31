/**
 * focusSensorHOC as a reactive controller: tracks whether the focus is inside the host (`focused`), requesting an
 * update when that changes. The host binds the controller to `focusin` and `focusout` of the first element of its
 * template, which has `tabindex="0"` and takes the focus of the host; these events also come from shadow roots
 * below it.
 */
export default class FocusSensorController {
  focused = false;

  skipNextCapture = false;

  constructor(host, options = {scrollOnTableFocus: true}) {
    this.host = host;
    this.options = options;
  }

  /** The `focused` prop of the HOC: moves the focus into the host or out of it. */
  setFocused(focused) {
    const isInFocus = this.host.matches(':focus-within');
    if (focused && (!isInFocus || !this.focused)) {
      this.onFocusRestore();
    } else if (!focused && this.focused) {
      this.onFocusReset();
    }
  }

  onFocusRestore() {
    this.skipNextCapture = true;
    this.host.renderRoot.firstElementChild.focus({preventScroll: !this.options.scrollOnTableFocus});
  }

  onFocusReset() {
    this.host.shadowRoot.activeElement?.blur();
  }

  handleEvent(event) {
    switch (event.type) {
      case 'focusin':
        this.onFocusCapture(event);
        break;
      case 'focusout':
        this.onBlurCapture(event);
        break;
      default:
    }
  }

  onFocusCapture() {
    if (this.skipNextCapture) {
      this.skipNextCapture = false;
      return;
    }
    if (!this.focused) {
      this.focused = true;
      this.host.requestUpdate();
      this.options.onFocus?.();
    }
  }

  onBlurCapture() {
    if (this.focused) {
      setTimeout(function later(host) {
        if (!host.host.matches(':focus-within')) {
          host.focused = false;
          host.host.requestUpdate();
          host.options.onBlur?.();
        }
      }, 1, this);
    }
  }
}
