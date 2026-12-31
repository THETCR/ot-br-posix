import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';

import {iconStyles} from './header.css.js';
import Button from '../button/button';

/**
 * An icon button of the header: a `<ring-button>` with the header icon styles. `title` and `aria-label` go to
 * the button. `rotatable` turns the icon by 90 degrees while `active`. `count` (not in Ring UI) shows a number on
 * the icon, such as the items in a cart, and adds it to the accessible name.
 *
 * @csspart button - The <ring-button>
 */
export default class HeaderIcon extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
  };

  static properties = {

    /** SVG source of the icon, such as an import from @jetbrains/icons */
    icon: {type: String, useDefault: true},
    isRotatable: {type: Boolean, attribute: 'is-rotatable', reflect: true},
    isActive: {type: Boolean, attribute: 'is-active', reflect: true},
    isPrimary: {type: Boolean, attribute: 'is-primary', reflect: true},
    isLoaderShown: {type: Boolean, attribute: 'is-loader-shown', reflect: true},
    disabled: {type: Boolean, reflect: true},
    count: {type: Number, useDefault: true},
    // The aria-label of the host (HTMLElement#ariaLabel), forwarded to the button
    ariaLabel: {type: String, attribute: 'aria-label', useDefault: true},
    // Property only, as on the button: forwarded to it
    ariaExpanded: {type: String, attribute: false},
  };

  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};

  static styles = iconStyles;

  constructor() {
    super();
    this.icon = '';
    this.isRotatable = false;
    this.isActive = false;
    this.isPrimary = false;
    this.isLoaderShown = false;
    this.disabled = false;
    this.count = 0;
    this.ariaLabel = '';
    this.ariaExpanded = '';
  }

  render() {
    const {isRotatable: rotatable, isActive: active} = this;
    const hasCount = this.count > 0;
    const name = this.ariaLabel || this.title;
    return html`<ring-button
      part="button"
      class=${classMap({
        icon: true,
        rotatable,
        rotated: rotatable && active,
      })}
      .icon=${this.icon}
      ?is-active=${active}
      ?is-primary=${this.isPrimary}
      ?is-loader-shown=${this.isLoaderShown}
      ?disabled=${this.disabled}
      title=${this.title || nothing}
      .ariaExpanded=${this.ariaExpanded}
      aria-label=${(hasCount && name
        ? `${name}, ${this.count}`
        : this.ariaLabel) || nothing}
    ></ring-button>${hasCount
      ? html`<span class="count" aria-hidden="true">${this.count}</span>`
      : nothing}`;
  }
}
