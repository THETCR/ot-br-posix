import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import closeIcon from '@jetbrains/icons/close';
import exceptionIcon from '@jetbrains/icons/exception';
import infoIcon from '@jetbrains/icons/info-filled';
import successIcon from '@jetbrains/icons/success';
import warningIcon from '@jetbrains/icons/warning';
import {html, nothing, LitElement} from 'lit';

import Icon from '../icon/icon';
import Link from '../link/link';
import Tooltip from '../tooltip/tooltip';
import {styles} from './banner.css.js';

/**
 * Displays a banner: a message with an optional title, icon and close button.
 *
 * @slot - The message
 * @slot title - The title (`title` prop in React)
 * @fires close - On a click of the close button (shown when `closable` is set)
 */
export default class Banner extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-icon': Icon,
    'ring-link': Link,
    'ring-tooltip': Tooltip,
  };

  static properties = {
    mode: {type: String, reflect: true, useDefault: true},
    hasIcon: {type: Boolean, attribute: 'has-icon'},
    isInline: {type: Boolean, attribute: 'is-inline', reflect: true},

    /** Shows the close button (React `onClose`) */
    isClosable: {type: Boolean, attribute: 'is-closable'},
    closeButtonTitle: {type: String, attribute: 'close-button-title', useDefault: true},
    translations: {type: Object, attribute: false},
    _hasTitle: {type: Boolean, state: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.mode = 'info';
    this.hasIcon = false;
    this.isInline = false;
    this.isClosable = false;
    this.translations = {close: 'Close'};
    this._hasTitle = false;
    this.closeButtonTitle = '';
  }

  willUpdate() {
    // Before the first render, so that the slotchange that follows does not render again
    if (!this.hasUpdated) {
      this._hasTitle = !!this.querySelector(':scope > [slot=title]');
    }
  }

  render() {
    let icon = infoIcon;
    if (this.mode === 'error') {
      icon = exceptionIcon;
    } else if (this.mode === 'success') {
      icon = successIcon;
    } else if (this.mode === 'warning') {
      icon = warningIcon;
    }

    return html`${this.hasIcon
      ? html`<ring-icon .glyph=${icon} class="icon"></ring-icon>`
      : nothing}<div class="content"><div class="title" ?hidden=${!this._hasTitle}><slot name="title" @slotchange=${this.handleTitleChange}></slot></div><div class="description"><slot></slot></div></div>${this.isClosable
      ? html`<ring-tooltip .tooltipTitle=${this.closeButtonTitle
        ? this.closeButtonTitle
        : this.translations.close} class="closeButtonWrapper"><ring-link class="closeButton" is-pseudo aria-label="Close" @click=${this.handleClose}><ring-icon .glyph=${closeIcon}></ring-icon></ring-link></ring-tooltip>`
      : nothing}`;
  }

  handleTitleChange(event) {
    if (event.target instanceof HTMLSlotElement) {
      this._hasTitle = !!event.target.assignedNodes({flatten: true}).length;
    }
  }

  handleClose() {
    this.dispatchEvent(new CustomEvent('close', {bubbles: true, composed: true}));
  }
}
