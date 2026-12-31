import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextConsumer, ContextProvider, createContext} from '@lit/context';
import {html, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';

import {Listeners} from '../global/dom';
import scheduleRAF from '../global/schedule-raf';
import {ThemeProvider} from '../global/theme';
import {defaultDirections} from '../popup/popup.consts';
import {containsDeep} from '../tab-trap/tab-trap';
import {styles} from './tooltip.css.js';
import Popup from '../popup/popup';

const scheduleScroll = scheduleRAF();

const tooltipContext = createContext(Symbol.for('ring-tooltip'));

/**
 * Shows a popup with `tooltipTitle` (a string, React `title`) or the `title` slot (markup) when its content is
 * hovered or focused.
 *
 * @slot - The content the tooltip explains
 * @slot title - The tooltip content, when it is markup
 * @csspart popup - The tooltip popup box (ring-popup's popup part)
 */
export default class Tooltip extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-popup': Popup,
    'ring-theme-provider': ThemeProvider,
  };

  static properties = {
    tooltipTitle: {type: String, attribute: 'tooltip-title', useDefault: true},
    delay: {type: Number, useDefault: true},
    isSelfOverflowOnly: {type: Boolean, attribute: 'is-self-overflow-only'},
    popupProps: {type: Object, attribute: false},
    isTooltipEnabled: {type: Boolean, attribute: false},
    theme: {type: String, useDefault: true},
    isLong: {type: Boolean, attribute: 'is-long'},
    _isPopupShown: {type: Boolean, state: true},
    _isPopupMounted: {type: Boolean, state: true},
    _isNestedPopupShown: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    listening: {type: Boolean, attribute: false, noAccessor: true},
    timeout: {type: Number, attribute: false, noAccessor: true},

    listeners: {type: Object, attribute: false, noAccessor: true},
    internals: {type: Object, attribute: false, noAccessor: true},
    onScrollFrame: {type: Function, attribute: false, noAccessor: true},
    parentTooltip: {type: Object, attribute: false, noAccessor: true},
    provider: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.listeners = new Listeners();
    this.internals = this.attachInternals();
    this.onScrollFrame = this.hidePopup.bind(this);
    this.parentTooltip = new ContextConsumer(this, {context: tooltipContext, subscribe: true});
    this.provider = new ContextProvider(this, {context: tooltipContext});
    this.timeout = 0;
    this.listening = false;
    this.tooltipTitle = '';
    this.isSelfOverflowOnly = false;
    this.popupProps = {};
    this.isTooltipEnabled = true;
    this.theme = 'auto';
    this.isLong = false;
    this._isPopupShown = false;
    this._isPopupMounted = false;
    this._isNestedPopupShown = false;
    this.delay = 0;
  }

  connectedCallback() {
    super.connectedCallback();
    this.updateListeners();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timeout);
    this.listeners.removeAll();
    this.listening = false;
  }

  get hasTitle() {
    return typeof this.tooltipTitle === 'string' && !!this.tooltipTitle
      || !!this.querySelector(':scope > [slot=title]');
  }

  get isShow() {
    return this.hasTitle && this.isTooltipEnabled;
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    this.provider.setValue(this);
    // Before the render: hiding the popup after it would render again
    this.updateListeners();
    const title = this.tooltipTitle;
    const labelled = typeof title === 'string' && this.isShow;
    this.internals.ariaLabel = labelled
      ? title
      : '';
    this.internals.role = labelled
      ? 'tooltip'
      : '';
  }

  render() {
    const {popupProps, theme} = this;
    if (!(this._isPopupMounted || popupProps?.keepMounted)) {
      return html`<slot></slot>`;
    }

    const classNames = {
      tooltip: true,
      long: this.isLong,
    };
    for (const name of (popupProps?.className || '').split(' ')) {
      if (name) {
        classNames[name] = true;
      }
    }

    return html`<slot></slot><ring-theme-provider class="themeWrapper" theme=${theme} is-passed-to-popups><ring-popup
      exportparts="popup"
      class=${classMap(classNames)}
      .isFocusTrapped=${popupProps?.trapFocus || false}
      .anchorElement=${popupProps?.anchorElement || this}
      ?hidden=${popupProps?.hidden || !this._isPopupShown || this._isNestedPopupShown}
      .maxHeight=${typeof popupProps?.maxHeight === 'number' || typeof popupProps?.maxHeight === 'string'
        ? popupProps.maxHeight
        : 400}
      .isAttached=${popupProps?.attached || false}
      .top=${typeof popupProps?.top === 'number'
        ? popupProps.top
        : 4}
      .isCloseOnAnchorClickEnabled=${!!popupProps?.isCloseOnAnchorClickEnabled}
      .isKeptMounted=${popupProps?.keepMounted || false}
      .directions=${popupProps?.directions || defaultDirections}
      .isAutoPositioningEnabled=${!!popupProps?.isAutoPositioningEnabled || typeof popupProps?.isAutoPositioningEnabled === 'boolean'
        ? popupProps.isAutoPositioningEnabled
        : true}
      .hasLargeBorderRadius=${popupProps?.largeBorderRadius || false}
      .left=${popupProps?.left || 0}
      .offset=${popupProps?.offset || 0}
      .minWidth=${popupProps?.minWidth}
      @close-attempt=${this.handleCloseAttempt}
    >${typeof this.tooltipTitle === 'string' && this.tooltipTitle
      ? this.tooltipTitle
      : html`<slot name="title"></slot>`}</ring-popup></ring-theme-provider>`;
  }

  updateListeners() {
    const show = this.isShow;
    if (show && !this.listening) {
      this.addListeners();
    } else if (!show && this.listening) {
      this.hidePopup();
      this.listeners.removeAll();
      this.listening = false;
    }
  }

  addListeners() {
    this.listening = true;
    this.listeners.add({el: this, event: 'mouseenter', handler: this.tryToShowPopup});
    this.listeners.add({el: this, event: 'mouseleave', handler: this.hidePopup});
    this.listeners.add({el: this, event: 'focusin', handler: this.tryToShowPopup});
    this.listeners.add({el: this, event: 'focusout', handler: this.handleFocusOut});
    this.listeners.add({
      el: document,
      event: 'scroll',
      handler: this.handlerCallback.bind(this),
      options: {passive: true},
    });
  }

  handlerCallback() {
    scheduleScroll(this.onScrollFrame);
  }

  tryToShowPopup() {
    if (!this.isShow) {
      return;
    }

    const {delay} = this;

    if (delay) {
      clearTimeout(this.timeout);
      this.timeout = window.setTimeout(function showPopup(host) {
        host.showPopup();
      }, delay, this);
    } else {
      this.showPopup();
    }
  }

  showPopup() {
    if (this.isSelfOverflowOnly) {
      // inline element?
      if (!this.clientWidth && !this.clientHeight) {
        return;
      }
      if (this.scrollWidth <= this.clientWidth && this.scrollHeight <= this.clientHeight) {
        return;
      }
    }

    if (this.parentTooltip.value) {
      this.parentTooltip.value._isNestedPopupShown = true;
    }
    this._isPopupShown = true;
    this._isPopupMounted = true;
  }

  hidePopup() {
    clearTimeout(this.timeout);
    if (this.parentTooltip.value) {
      this.parentTooltip.value._isNestedPopupShown = false;
    }
    this._isPopupShown = false;
  }

  // Focus that moves into the popup stays in the tooltip (the popup renders inside it)
  handleFocusOut(event) {
    const related = event.relatedTarget;
    if (related instanceof Node && (related === this || containsDeep(this, related))) {
      return;
    }
    this.hidePopup();
  }

  // close-attempt of the tooltip's own popup, not of popups in its content
  handleCloseAttempt(event) {
    if (event.target === event.currentTarget) {
      this.hidePopup();
    }
  }
}
