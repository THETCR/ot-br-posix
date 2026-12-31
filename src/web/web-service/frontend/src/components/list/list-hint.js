import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';

import {styles} from './list-hint.css.js';

/**
 * A hint below a list (List.ListHint in React).
 *
 * @slot - The hint (label in React)
 */
export default class ListHint extends ScopedElementsMixin(LitElement) {
  static styles = styles;

  render() {
    return html`<slot></slot>`;
  }
}
