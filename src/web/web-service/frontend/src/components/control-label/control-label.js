import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';

import {styles} from './control-label.css.js';

/**
 * Displays the label of a form control.
 *
 * @slot - Label text
 * @csspart label - The <label>
 */
class ControlLabel extends ScopedElementsMixin(LitElement) {
  static properties = {
    type: {type: String, reflect: true, useDefault: true},
    disabled: {type: Boolean, reflect: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.type = 'secondary';
    this.disabled = false;
  }

  render() {
    return html`<label part="label" class=${classMap({
      label: true,
      secondaryLabel: this.type === 'secondary',
      formLabel: this.type === 'form',
      disabledLabel: this.disabled,
    })}><slot></slot></label>`;
  }
}

export default ControlLabel;
