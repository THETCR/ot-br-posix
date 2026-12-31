import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';

import {styles} from './text.css.js';

/**
 * A component for rendering text content.
 *
 * @slot - Text content
 */
export default class Text extends ScopedElementsMixin(LitElement) {
  static properties = {
    isInfo: {type: Boolean, attribute: 'is-info', reflect: true},
    size: {type: String, reflect: true, useDefault: true},
    isBold: {type: Boolean, attribute: 'is-bold', reflect: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.isInfo = false;
    this.size = 'm';
    this.isBold = false;
  }

  render() {
    return html`<slot></slot>`;
  }
}
