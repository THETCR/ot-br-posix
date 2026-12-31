import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';

import {styles} from './control-help.css.js';

/**
 * Displays the help text of a form control.
 *
 * @slot - Help text
 */
export default class ControlHelp extends ScopedElementsMixin(LitElement) {
  static styles = styles;

  render() {
    return html`<slot></slot>`;
  }
}
