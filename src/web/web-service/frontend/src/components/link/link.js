import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';

import {handleLinkClick} from './clickable-link';
import {styles} from './link.css.js';

/**
 * Displays a link. Without `href` (or with `pseudo`), renders a button that looks like a link.
 *
 * @slot - Link content
 * @csspart link - The <a> or <button>
 * @fires conditional-click - On every click of a link; `detail.isPlainLeft` tells whether it was a plain left click
 * @fires plain-left-click - On a plain left click; cancel it to prevent the navigation
 */
export default class Link extends ScopedElementsMixin(LitElement) {
  static properties = {
    href: {type: String, useDefault: true},
    target: {type: String, useDefault: true},
    rel: {type: String, useDefault: true},
    download: {type: String, useDefault: true},
    isActive: {type: Boolean, attribute: 'is-active', reflect: true},
    isInherited: {type: Boolean, attribute: 'is-inherited', reflect: true},
    isPseudo: {type: Boolean, attribute: 'is-pseudo', reflect: true},
    isHovered: {type: Boolean, attribute: 'is-hovered', reflect: true},
    // The aria-label of the host (HTMLElement#ariaLabel), forwarded to the <a> or <button>
    ariaLabel: {type: String, attribute: 'aria-label', useDefault: true},
    // The aria-current of the host, forwarded to the <a> or <button>
    ariaCurrent: {type: String, attribute: 'aria-current', useDefault: true},
  };

  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};

  static styles = styles;

  constructor() {
    super();
    this.isActive = false;
    this.isInherited = false;
    this.isPseudo = false;
    this.isHovered = false;
    this.ariaLabel = '';
    this.ariaCurrent = '';
    this.href = '';
    this.target = '';
    this.rel = '';
    this.download = '';
  }

  render() {
    const useButton = this.isPseudo || !this.href;
    const classes = classMap({
      link: true,
      active: this.isActive,
      inherit: this.isInherited,
      hover: this.isHovered,
      pseudo: useButton,
    });
    if (useButton) {
      return html`<button type="button" part="link" class=${classes} aria-label=${this.ariaLabel || nothing} aria-current=${this.ariaCurrent || nothing} @click=${this.handleButtonClick}><slot></slot></button>`;
    }

    return html`<a
      part="link"
      class=${classes}
      href=${this.href}
      target=${this.target || nothing}
      rel=${this.rel || nothing}
      download=${this.download || nothing}
      aria-label=${this.ariaLabel || nothing}
      aria-current=${this.ariaCurrent || nothing}
      @click=${this.handleLinkClick}
    ><slot></slot></a>`;
  }

  handleLinkClick(event) {
    handleLinkClick(this, event);
  }

  handleButtonClick(event) {
    this.dispatchEvent(new CustomEvent('plain-left-click', {detail: event, bubbles: true, composed: true}));
  }
}
