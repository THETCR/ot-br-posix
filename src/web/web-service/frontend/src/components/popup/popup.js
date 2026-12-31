import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextConsumer} from '@lit/context';
import {html, nothing, ReactiveElement, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';

import getUID from '../global/get-uid';
import scheduleRAF from '../global/schedule-raf';
import {getStyles, Listeners} from '../global/dom';
import {resolveTheme, themeContext, ThemeProvider} from '../global/theme';
import ShortcutsController from '../shortcuts/shortcuts';
import position from './position';
import {getCSSAnchorPositioningStyles} from './position-css';
import {defaultDirections} from './popup.consts';
import {popupTargetContext} from './popup.target';
import {styles} from './popup.css.js';
import TabTrap from '../tab-trap/tab-trap';

export {defaultDirections};
export {popupTargetContext};

/**
 * Displays a popup next to its anchor (`anchorElement`, by default the parent element; inside a shadow root
 * without a parent element, its host). The popup renders in place, as a `popover="manual"` element in the top
 * layer, positioned with CSS anchor positioning (`showPopover({source: anchor})` makes the anchor its implicit
 * anchor, also across shadow roots).
 *
 * Hide it with the native `hidden` attribute/property (React `hidden` prop); unless `keep-mounted` is set, the
 * popup box (and the slotted content's place in it) is not rendered while hidden.
 *
 * `directions` are tried in the listed order (`position-try-fallbacks`), see `Directions` and
 * `defaultDirections`. `top`/`left` shift the popup, `offset` is the gap to the anchor, `minWidth` is a number
 * of pixels or `'target'` (the anchor width), `maxHeight` a number of pixels or `'screen'`.
 *
 * Popups inside a `<ring-popup-target>` (or with a `target`) measure their auto-positioning against it
 * (`popupTargetContext`).
 *
 * @slot - Popup content
 * @csspart popup - The popup box (className in React): style it with `ring-popup::part(popup)`
 * @fires close-attempt - On Esc and on a click outside (`detail: {event, isEsc}`); the popup does not hide itself.
 * Nested popups' events bubble through their parents: compare `event.target`
 * @fires esc-press - On Esc (`detail`: the keyboard event)
 * @fires outside-click - On a click outside the popup (`detail`: the click event)
 * @fires direction-change - When the direction the popup opens in changes (`detail`: the `Directions` value)
 * @fires show - When the popup has been shown
 */
export default class Popup extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-tab-trap': TabTrap,
    'ring-theme-provider': ThemeProvider,
  };

  static properties = {
    isCloseOnAnchorClickEnabled: {type: Boolean, attribute: false},

    /** Whether Esc attempts to close the popup */
    areShortcutsEnabled: {type: Boolean, attribute: false},

    /** Keeps the popup's DOM (and its content's state) while hidden */
    isKeptMounted: {type: Boolean, attribute: 'is-kept-mounted'},
    directions: {type: Array, attribute: false},

    /** Whether the direction reported by `direction-change` is chosen among `directions` by the space available */
    isAutoPositioningEnabled: {type: Boolean, attribute: false},
    top: {type: Number, useDefault: true},
    left: {type: Number, useDefault: true},
    offset: {type: Number, useDefault: true},

    /** Popup adjacent to an input, without upper border and shadow */
    isAttached: {type: Boolean, attribute: 'is-attached'},

    /** Set to true whenever popup contains focusable and scrollable content */
    isFocusTrapped: {type: Boolean, attribute: 'is-focus-trapped'},
    isAutoFocusFirstEnabled: {type: Boolean, attribute: 'is-auto-focus-first-enabled'},
    hasLargeBorderRadius: {type: Boolean, attribute: 'has-large-border-radius'},
    anchorElement: {type: Object, attribute: false},

    /** Overrides the target of `popupTargetContext`: an element */
    target: {type: Object, attribute: false},
    maxHeight: {type: Number, attribute: false},
    minWidth: {type: Number, attribute: false},
    // Set without a render, so without an accessor
    uid: {type: String, attribute: false, noAccessor: true},
    display: {type: Number, attribute: false, noAccessor: true},
    shownDirection: {type: String, attribute: false, noAccessor: true},
    listenersEnabled: {type: Boolean, attribute: false, noAccessor: true},
    clickStartedInsidePopup: {type: Boolean, attribute: false, noAccessor: true},
    shownAnchor: {type: Object, attribute: false, noAccessor: true},
    prevTimeout: {type: Number, attribute: false, noAccessor: true},

    popupTarget: {type: Object, attribute: false, noAccessor: true},
    theme: {type: Object, attribute: false, noAccessor: true},
    popupShortcutsMap: {type: Object, attribute: false, noAccessor: true},
    listeners: {type: Object, attribute: false, noAccessor: true},
    redrawScheduler: {type: Function, attribute: false, noAccessor: true},
    onRedraw: {type: Function, attribute: false, noAccessor: true},
    shortcutsController: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.popupTarget = new ContextConsumer(this, {context: popupTargetContext, subscribe: true});
    this.theme = new ContextConsumer(this, {context: themeContext, subscribe: true});
    this.popupShortcutsMap = {esc: this.handleEscPress.bind(this)};
    this.listeners = new Listeners();
    this.redrawScheduler = scheduleRAF(true);
    this.onRedraw = this.updatePosition.bind(this);
    this.prevTimeout = 0;
    this.uid = getUID('popup-');
    this.shortcutsController = new ShortcutsController(this, {
      map: this.popupShortcutsMap,
      scope: this.uid,
      disabled: true,
    });
    // 1 while the popup is not positioned yet, 2 once it is. Not state: the position is known after the render,
    // and a state change there would render again.
    this.display = 1;
    this.shownDirection = '';
    this.listenersEnabled = false;
    this.clickStartedInsidePopup = false;
    this.shownAnchor = {};
    this.isCloseOnAnchorClickEnabled = true;
    this.areShortcutsEnabled = true;
    this.isKeptMounted = false;
    this.directions = defaultDirections;
    this.isAutoPositioningEnabled = true;
    this.top = 0;
    this.left = 0;
    this.offset = 0;
    this.isAttached = false;
    this.isFocusTrapped = false;
    this.isAutoFocusFirstEnabled = false;
    this.hasLargeBorderRadius = false;
    this.maxHeight = 0;
    this.minWidth = 0;
    this.anchorElement = {};
    this.target = {};
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.isVisible()) {
      this.setListenersEnabled(true);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.setListenersEnabled(false);
    this.shownAnchor = {};
  }

  // `hidden` is the native attribute: Lit does not observe it
  static get observedAttributes() {
    return [...super.observedAttributes, 'hidden'];
  }

  /** The popup box (popup in React) */
  get popup() {
    return this.renderRoot.querySelector('.popup');
  }

  attributeChangedCallback(name, old, value) {
    if (name === 'hidden') {
      this.requestUpdate('hidden', typeof old === 'string');
    } else {
      super.attributeChangedCallback(name, old, value);
    }
  }

  /** Returns visibility state */
  isVisible() {
    return !this.hidden;
  }

  /** The element the popup measures its auto-positioning against: `target`, or the one of the context */
  getContainer() {
    const target = this.target instanceof Element
      ? this.target
      : this.popupTarget.value;
    if (target instanceof Element) {
      return target;
    }
  }

  render() {
    const {hidden} = this;
    if (!this.isKeptMounted && hidden) {
      return nothing;
    }
    const anchor = this.getAnchor();

    // mouse handlers are used to track clicking on inner elements
    const box = html`<div popover="manual" part="popup" class=${classMap({
      popup: true,
      cssAnchoredPopup: true,
      attached: this.isAttached,
      hidden,
      // Taken off by updatePosition() without a render. Off while hidden, so that this class map adds it again.
      showing: !hidden && this.display === 1,
      largeBorderRadius: this.hasLargeBorderRadius,
    })} style=${styleMap(!anchor
      ? {}
      : getCSSAnchorPositioningStyles({
        anchor,
        minWidth: this.minWidth,
        top: this.top,
        left: this.left,
        directions: this.directions,
        offset: this.offset,
        maxHeight: this.maxHeight,
      }))} role="presentation">${this.getInternalContent()}</div>`;

    // A portaled React popup takes the page's theme unless the ThemeProvider passes its theme to popups
    const popupTheme = this.getPopupTheme();
    return !popupTheme
      ? box
      : html`<ring-theme-provider class="themeWrapper" theme=${popupTheme}>${box}</ring-theme-provider>`;
  }

  updated(changed) {
    super.updated(changed);
    const {hidden} = this;
    this.shortcutsController.setProps({
      map: this.popupShortcutsMap,
      scope: this.uid,
      disabled: !this.areShortcutsEnabled || hidden,
    });
    if (changed.has('hidden') && this.hasUpdated && this.isConnected) {
      this.setListenersEnabled(!hidden);
    }
    if (hidden) {
      this.display = 1;
    }
    this.updatePopover();

    this.redraw();
  }

  /** The content of the popup box: subclasses (PopupMenu) override it */
  getInternalContent() {
    return this.isFocusTrapped
      ? html`<ring-tab-trap .isAutoFocusFirstEnabled=${this.isAutoFocusFirstEnabled} is-focus-back-on-exit-enabled><slot></slot></ring-tab-trap>`
      : html`<slot></slot>`;
  }

  /** The theme of the outermost provider (the page) when the nearest one has another and does not pass it to popups */
  getPopupTheme() {
    const context = this.theme.value;
    if (!context || context.passToPopups) {
      return;
    }
    let pageProvider;
    let node = this.parentNode;
    while (node) {
      if (node instanceof ThemeProvider) {
        pageProvider = node;
      }
      node = node instanceof ShadowRoot
        ? node.host
        : node.parentNode;
    }
    if (!pageProvider) {
      return;
    }
    const pageTheme = resolveTheme(pageProvider.theme);
    if (pageTheme === context.theme) {
      return;
    }
    return pageTheme;
  }

  getAnchor() {
    if (this.anchorElement instanceof Element) {
      return this.anchorElement;
    }
    const root = this.getRootNode();
    return this.parentElement || root.host;
  }

  /** Puts the popup box in the top layer, anchored to the anchor, or takes it out of it. */
  updatePopover() {
    const {popup} = this;
    if (!popup) {
      this.shownAnchor = {};
      return;
    }
    const anchor = this.getAnchor();
    const open = popup.matches(':popover-open');
    if (this.hidden || !this.isConnected) {
      if (open) {
        popup.hidePopover();
      }
      this.shownAnchor = {};
      return;
    }
    if (open && this.shownAnchor === anchor) {
      return;
    }
    if (open) {
      popup.hidePopover();
    }
    popup.showPopover(!anchor
      ? {}
      : {source: anchor});
    this.shownAnchor = anchor;
  }

  position() {
    const container = this.getContainer();
    return position({
      popup: this.popup,
      container: container && getStyles(container).position !== 'static' && container,
      anchor: this.getAnchor(),
      directions: this.directions,
      isAutoPositioningEnabled: this.isAutoPositioningEnabled,
      sidePadding: 8,
      top: this.top,
      left: this.left,
      offset: this.offset,
      maxHeight: this.maxHeight,
      minWidth: this.minWidth,
    });
  }

  setListenersEnabled(enable) {
    if (enable && !this.listenersEnabled) {
      clearTimeout(this.prevTimeout);
      this.prevTimeout = window.setTimeout(function later(host) {
        host.listenersEnabled = true;
        host.listeners.add({el: document, event: 'pointerdown', handler: host.handleDocumentPointerDown.bind(host), options: true});
        host.listeners.add({el: document, event: 'click', handler: host.handleDocumentClick.bind(host), options: true});
      }, 0, this);

      return;
    }

    if (!enable) {
      this.listeners.removeAll();
      clearTimeout(this.prevTimeout);
      this.listenersEnabled = false;
    }
  }

  closeAttempt(event, isEsc) {
    this.dispatchEvent(new CustomEvent('close-attempt', {
      bubbles: true,
      composed: true,
      detail: {event, isEsc},
    }));
  }

  eventIsInsidePopup(event) {
    const {popup} = this;
    return !!popup && event.composedPath().includes(popup);
  }

  handleEscPress(event) {
    this.dispatchEvent(new CustomEvent('esc-press', {bubbles: true, composed: true, detail: event}));
    this.closeAttempt(event, true);
    event.preventDefault?.();
    return false;
  }

  async updatePosition() {
    if (!this.popup) {
      return;
    }
    const {direction} = this.position();
    if (direction && this.shownDirection !== direction) {
      this.shownDirection = direction;
      this.dispatchEvent(new CustomEvent('direction-change', {bubbles: true, composed: true, detail: direction}));
    }
    const wasShown = this.display === 2;
    this.display = this.hidden
      ? 1
      : 2;
    this.popup.classList.toggle('showing', this.display === 1);
    if (!wasShown && this.display === 2) {
      await this.updateComplete;
      this.dispatchEvent(new CustomEvent('show', {bubbles: true, composed: true}));
    }
  }

  redraw() {
    if (this.isVisible()) {
      this.redrawScheduler(this.onRedraw);
    }
  }

  handleDocumentPointerDown(event) {
    this.clickStartedInsidePopup = this.eventIsInsidePopup(event);
  }

  handleDocumentClick(event) {
    const {clickStartedInsidePopup} = this;
    this.clickStartedInsidePopup = false;
    // Seen from a document listener, `target` is the outermost shadow host, as in React
    const {target} = event;
    const anchor = this.getAnchor();

    if (
      this.eventIsInsidePopup(event)
      || clickStartedInsidePopup
      || !this.listenersEnabled
      || !this.isCloseOnAnchorClickEnabled && anchor && event.composedPath().includes(anchor)
      // ignore clicks in foreign shadow DOM, e.g., Grammarly suggestions; Lit hosts are ours
      || target instanceof Element && target.shadowRoot && !(target instanceof ReactiveElement)
    ) {
      return;
    }

    this.dispatchEvent(new CustomEvent('outside-click', {bubbles: true, composed: true, detail: event}));
    this.closeAttempt(event, false);
  }
}
