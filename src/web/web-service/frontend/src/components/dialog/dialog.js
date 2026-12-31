import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import closeIcon from '@jetbrains/icons/close';
import {ContextConsumer, ContextProvider, ContextRoot} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {ref} from 'lit/directives/ref.js';

import {defaultI18nContext, i18nContext} from '../i18n/i18n-context';
import getUID from '../global/get-uid';
import ShortcutsController from '../shortcuts/shortcuts';
import {popupTargetContext} from '../popup/popup.target';
import {preventerFactory as scrollPreventerFactory} from './dialog-body-scroll-preventer';
import {styles} from './dialog.css.js';
import AdaptiveIsland from '../island/adaptive-island';
import Button from '../button/button';
import TabTrap from '../tab-trap/tab-trap';

// Chrome closes a modal dialog on repeated Esc presses even if `cancel` is prevented, but not on a prevented keydown
function preventEscClose(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
  }
}

/**
 * A simple way to present content above an enclosing view. The dialog is a `<dialog>` in the top layer
 * (`showModal()`), so it covers the page wherever it is declared (React portals it to document.body).
 * Popups inside measure their auto-positioning against the dialog (`popupTargetContext`).
 *
 * @slot - Dialog content: usually a `<ring-island-header>`, a `<ring-island-content>` and a `<ring-panel>`
 * @csspart container - The <dialog> (className in React)
 * @csspart content - The island (contentClassName in React)
 * @fires overlay-click - On a click on the overlay (requires `overlay-clickable`); `detail` is the click event
 * @fires esc-press - On Esc while shown; `detail` is the keyboard event
 * @fires close-click - On a click on the close button; `detail` is the click event
 * @fires close-attempt - On any of the above (onCloseAttempt in React); `detail` is the original event
 */
export default class Dialog extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-adaptive-island': AdaptiveIsland,
    'ring-button': Button,
    'ring-tab-trap': TabTrap,
  };

  static properties = {
    isShown: {type: Boolean, attribute: 'is-shown'},

    /** The accessible name of the dialog */
    label: {type: String, useDefault: true},

    /**
     * Whether the overlay is clickable (React renders it when onOverlayClick or onCloseAttempt is passed):
     * set it when listening to `overlay-click` or `close-attempt`
     */
    isOverlayClickable: {type: Boolean, attribute: 'is-overlay-clickable'},
    isCloseButtonShown: {type: Boolean, attribute: 'is-close-button-shown'},
    shortcutOptions: {type: Object, attribute: false},
    isCloseButtonInside: {type: Boolean, attribute: 'is-close-button-inside'},
    closeButtonTitle: {type: String, attribute: 'close-button-title', useDefault: true},

    /** Focus trap may break popups inside dialog, so use it carefully */
    isFocusTrapped: {type: Boolean, attribute: 'is-focus-trapped'},
    isAutoFocusFirstEnabled: {type: Boolean, attribute: false},
    isFocusBackOnCloseEnabled: {type: Boolean, attribute: false},
    isFocusBackOnExitEnabled: {type: Boolean, attribute: 'is-focus-back-on-exit-enabled'},
    isDense: {type: Boolean, attribute: 'is-dense'},

    /**
     * Not in Ring UI: shows the dialog as a drawer that fills the height of the screen from one side, `start`
     * (left) or `end` (right). Its content scrolls inside it.
     */
    drawer: {type: String, reflect: true, useDefault: true},

    /** Shows the <dialog> with its own backdrop (`modal`) or without one, instead of the overlay container */
    isNative: {type: Boolean, attribute: 'is-native'},
    isModal: {type: Boolean, attribute: false},
    isBodyScrollPrevented: {type: Boolean, attribute: false},
    // Set without a render, so without an accessor
    i18n: {type: Object, attribute: false, noAccessor: true},
    scrollPreventer: {type: Object, attribute: false, noAccessor: true},
    shortcutsMap: {type: Object, attribute: false, noAccessor: true},
    popupTargetProvider: {type: Object, attribute: false, noAccessor: true},
    shortcuts: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  handleEscKey(event) {
    if (this.isShown) {
      this.dispatch('esc-press', event);
      this.dispatch('close-attempt', event);
    }
    return false;
  }

  constructor() {
    super();
    this.i18n = new ContextConsumer(this, {context: i18nContext, subscribe: true});
    this.scrollPreventer = scrollPreventerFactory(getUID('preventer-'));
    this.shortcutsMap = {
      esc: this.handleEscKey.bind(this),
    };
    this.popupTargetProvider = new ContextProvider(this, {context: popupTargetContext});
    this.isShown = false;
    this.label = 'Dialog';
    this.isOverlayClickable = false;
    this.isCloseButtonShown = false;
    this.shortcutOptions = {modal: false};
    this.isCloseButtonInside = false;
    this.isFocusTrapped = false;
    this.isAutoFocusFirstEnabled = true;
    this.isFocusBackOnCloseEnabled = true;
    this.isFocusBackOnExitEnabled = false;
    this.isDense = false;
    this.isNative = false;
    this.isModal = true;
    this.isBodyScrollPrevented = true;
    this.shortcuts = new ShortcutsController(this, this.shortcutsProps());
    // The children connect before the island renders: their requests for the island's contexts (the adaptive
    // header phase, the content scroll handler) are answered again once the island provides them
    new ContextRoot().attach(this);
    this.closeButtonTitle = '';
    this.drawer = '';
  }

  connectedCallback() {
    super.connectedCallback();
    this.toggleScrollPreventer();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.scrollPreventer.reset();
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    this.shortcuts.setProps(this.shortcutsProps());
  }

  updated(changed) {
    super.updated(changed);
    if (this.isNative && changed.has('isShown')) {
      this.toggleNativeDialog();
    }
    const dialog = this.renderRoot.querySelector('dialog');
    if (!this.isNative && dialog && !dialog.open) {
      dialog.showModal();
    }
    if (changed.has('isShown')) {
      this.toggleScrollPreventer();
    }
  }

  render() {
    const {isNative: native, isShown: show, isCloseButtonInside: closeButtonInside, closeButtonTitle} = this;
    const content = html`${this.isOverlayClickable
      ? html`<div role="presentation" class="clickableOverlay" @click=${this.handleClick}></div>`
      : nothing}<div class="innerContainer"><ring-adaptive-island
      part="content"
      class=${classMap({
        content: true,
        dense: this.isDense,
        contentCloseButtonOutside: !closeButtonInside,
        contentCloseButtonInside: closeButtonInside,
      })}
      role="dialog"
      aria-label=${this.label}
    ><slot></slot>${this.isCloseButtonShown
      ? html`<ring-button
        icon=${closeIcon}
        class=${classMap({closeButton: true, closeButtonOutside: !closeButtonInside, closeButtonInside})}
        @click=${this.onCloseClick}
        title=${closeButtonTitle || nothing}
        aria-label=${typeof closeButtonTitle === 'string' && closeButtonTitle
          ? closeButtonTitle
          : (this.i18n.value || defaultI18nContext).translate('close')}
      ></ring-button>`
      : nothing}</ring-adaptive-island></div>`;
    const target = html`<div class="popupTarget" ${ref(this.setPopupTarget)}></div>`;

    if (native) {
      // The UA focuses the first focusable element of a shown <dialog>, but not into slotted shadow DOM: a tab
      // trap (only while shown, so that it focuses on every show and gives the focus back on close) does it
      const body = show
        ? html`<ring-tab-trap .isTrapEnabled=${false}>${content}${target}</ring-tab-trap>`
        : html`${content}${target}`;
      return html`<dialog
        part="container"
        class="nativeDialog"
        ?data-rg-modal-dialog-container=${this.isModal}
      >${body}</dialog>`;
    }

    if (!show) {
      return nothing;
    }

    // React's dialog is no <dialog>: Esc only attempts to close it
    return html`<dialog
      part="container"
      class="container"
      data-rg-modal-dialog-container=""
      @cancel=${this.handleCancel}
      @keydown=${preventEscClose}
    ><ring-tab-trap
      .isTrapEnabled=${this.isFocusTrapped}
      .isAutoFocusFirstEnabled=${this.isAutoFocusFirstEnabled}
      .isFocusBackOnCloseEnabled=${this.isFocusBackOnCloseEnabled}
      ?is-focus-back-on-exit-enabled=${this.isFocusBackOnExitEnabled}
    >${content}${target}</ring-tab-trap></dialog>`;
  }

  shortcutsProps() {
    // React renders the Shortcuts of a non-native dialog only while it is shown
    return {map: this.shortcutsMap, options: this.shortcutOptions, disabled: !this.isNative && !this.isShown};
  }

  toggleNativeDialog() {
    const dialog = this.renderRoot.querySelector('dialog');
    if (!dialog) {
      return;
    }
    if (this.isShown) {
      dialog.open = false;
      if (this.isModal) {
        dialog.showModal();
      } else {
        dialog.show();
      }
    } else {
      dialog.close();
    }
  }

  toggleScrollPreventer() {
    if (!this.isBodyScrollPrevented) {
      return;
    }
    if (this.isShown) {
      this.scrollPreventer.prevent();
    } else {
      this.scrollPreventer.reset();
    }
  }

  dispatch(type, event) {
    this.dispatchEvent(new CustomEvent(type, {bubbles: true, composed: true, detail: event}));
  }

  setPopupTarget(element) {
    if (element) {
      this.popupTargetProvider.setValue(element);
    }
  }

  handleCancel(event) {
    event.preventDefault();
  }

  handleClick(event) {
    this.dispatch('overlay-click', event);
    this.dispatch('close-attempt', event);
  }

  onCloseClick(event) {
    this.dispatch('close-click', event);
    this.dispatch('close-attempt', event);
  }
}
