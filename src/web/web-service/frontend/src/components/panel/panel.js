import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';

import {styles} from './panel.css.js';

/**
 * Displays a button panel.
 *
 * @slot - Panel content, usually buttons
 */
export default class Panel extends ScopedElementsMixin(LitElement) {
  static styles = styles;

  render() {
    return html`<slot></slot>`;
  }
}
