import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';

import {isNodeInVisiblePartOfPage} from '../global/dom';
import {styles} from './tab-trap.css.js';
import settled from '../global/settled';

/** The focused element, looking into shadow roots. */
export function getDeepActiveElement() {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

/** The parent in the flat tree: the slot a node is assigned to, the host of a shadow root, else the parent node. */
function flatParent(node) {
  if (node instanceof ShadowRoot) {
    return node.host;
  }
  return node.assignedSlot || node.parentNode;
}

/**
 * Whether `node` is `container` or inside it in the flat tree: through shadow roots and the slots that content
 * is assigned to (a trap inside a popup's shadow contains the popup's slotted children).
 */
export function containsDeep(container, node) {
  let current = node;
  while (current) {
    if (current === container) {
      return true;
    }
    current = flatParent(current);
  }
  return false;
}

/** The elements matching FOCUSABLE_ELEMENTS in the flat tree below `root`: slots and shadow roots are entered. */
function collectFocusable(root) {
  const result = [];
  const children = root instanceof HTMLSlotElement
    ? root.assignedElements({flatten: true})
    : [...root.children];
  for (const child of children) {
    if (child instanceof HTMLElement && child.matches('input, button, select, textarea, a[href], *[tabindex]:not([data-trap-button]):not([data-scrollable-container])') && child.tabIndex >= 0) {
      result.push(child);
    }
    result.push(...collectFocusable(child.shadowRoot || child));
  }
  return result;
}

/**
 * Disallows tabbing out of a designated area. The focusable elements may be inside shadow roots below it.
 *
 * @slot - The trapped content
 */
export default class TabTrap extends ScopedElementsMixin(LitElement) {
  static properties = {
    isTrapEnabled: {type: Boolean, attribute: false},
    isAutoFocusFirstEnabled: {type: Boolean, attribute: false},
    isFocusBackOnCloseEnabled: {type: Boolean, attribute: false},
    isFocusBackOnExitEnabled: {type: Boolean, attribute: 'is-focus-back-on-exit-enabled'},
    // Set without a render, so without an accessor
    previousFocusedNode: {type: Object, attribute: false, noAccessor: true},
    trapWithoutFocus: {type: Boolean, attribute: false, noAccessor: true},
    mounted: {type: Boolean, attribute: false, noAccessor: true},

    focusDone: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.focusDone = settled();
    // Captured on creation, before the children can focus themselves (as focus-trap-react does)
    this.previousFocusedNode = getDeepActiveElement();
    this.trapWithoutFocus = false;
    this.mounted = false;
    this.isTrapEnabled = true;
    this.isAutoFocusFirstEnabled = true;
    this.isFocusBackOnCloseEnabled = true;
    this.isFocusBackOnExitEnabled = false;
  }

  connectedCallback() {
    super.connectedCallback();
    this.mounted = true;
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.mounted = false;
    if (this.isFocusBackOnCloseEnabled) {
      this.restoreFocusIfUnmounted();
    }
  }

  updated(changed) {
    super.updated(changed);
    if (changed.has('isAutoFocusFirstEnabled') || changed.has('isTrapEnabled') || changed.has('isFocusBackOnCloseEnabled')) {
      this.focusDone = this.focusOnUpdate();
    }
  }

  // updateComplete includes the initial focusing, which waits for the elements inside to render.
  async getUpdateComplete() {
    const result = await super.getUpdateComplete();
    await this.focusDone;
    return result;
  }

  render() {
    if (!this.isTrapEnabled) {
      return html`<slot></slot>`;
    }

    // The trap buttons never actually stay focused
    return html`<div tabindex="0" class="trapButton" @focus=${this.focusLastIfEnabled} @blur=${this.handleBlurIfWithoutFocus} data-trap-button></div><slot></slot><div tabindex="0" @focus=${this.restoreFocusOrFocusFirst} data-trap-button></div>`;
  }

  async focusOnUpdate() {
    // React renders the children before the effect runs; here the elements inside render after the trap.
    const pending = [];
    for (const element of this.querySelectorAll('*')) {
      if (element instanceof LitElement) {
        pending.push(element.updateComplete);
      }
    }
    await Promise.all(pending);
    if (this.isAutoFocusFirstEnabled) {
      this.focusFirst();
    } else if (this.isTrapEnabled) {
      const previousFocusedElementIsInContainer = containsDeep(this, this.previousFocusedNode);

      // The component wrapped in TabTrap can already have a focused element (e.g. Date Picker),
      // so we need to check if it does. If so, we don't need to focus anything.
      const currentlyFocusedElementIsInContainer = containsDeep(this, getDeepActiveElement());

      if (!previousFocusedElementIsInContainer && !currentlyFocusedElementIsInContainer) {
        this.trapWithoutFocus = true;
        this.renderRoot.querySelector('.trapButton')?.focus();
      }
    }
  }

  // Tells whether the focus went back
  restoreFocusIfUnmounted() {
    const {previousFocusedNode} = this;
    if (previousFocusedNode instanceof HTMLElement && isNodeInVisiblePartOfPage(previousFocusedNode) && !this.mounted) {
      previousFocusedNode.focus({preventScroll: true});
      return true;
    }
    return false;
  }

  focusElement(first) {
    const tabables = [...this.renderRoot.querySelectorAll('slot')].flatMap(slot => collectFocusable(slot));

    const toBeFocused = first
      ? tabables.at(0)
      : tabables.at(-1);

    toBeFocused?.focus();
  }

  focusFirst() {
    this.focusElement(true);
  }

  focusLast() {
    this.focusElement(false);
  }

  focusLastIfEnabled(event) {
    if (this.trapWithoutFocus) {
      return;
    }
    if (this.isFocusBackOnExitEnabled) {
      const prevFocused = event.relatedTarget;
      if (prevFocused instanceof Node && containsDeep(this, prevFocused) && !this.restoreFocusIfUnmounted()) {
        this.focusLast();
      }
    } else {
      this.focusLast();
    }
  }

  handleBlurIfWithoutFocus(event) {
    if (!this.trapWithoutFocus) {
      return;
    }
    this.trapWithoutFocus = false;

    const newFocused = event.relatedTarget;
    if (!newFocused) {
      return;
    }

    if (newFocused instanceof Node && containsDeep(this, newFocused)) {
      return;
    }

    this.focusLast();
  }

  restoreFocusOrFocusFirst() {
    if (!this.isFocusBackOnExitEnabled || !this.restoreFocusIfUnmounted()) {
      this.focusFirst();
    }
  }
}
