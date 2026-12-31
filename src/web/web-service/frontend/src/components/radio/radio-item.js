import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextConsumer, createContext} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {live} from 'lit/directives/live.js';
import {ifDefined} from 'lit/directives/if-defined.js';

import ControlHelp from '../control-help/control-help';
import getUID from '../global/get-uid';
import {styles} from './radio.css.js';

export const radioContext = createContext(Symbol.for('ring-radio'));

/**
 * Displays a radio button. Inside `<ring-radio>` it takes its name, checked state and disabled state from the
 * group and reports a selection to it; alone, it works like a plain radio input.
 *
 * @slot - Label content
 * @csspart radio - The <label> root
 * @csspart input - The native <input type="radio">
 * @fires change - Only outside a group: when the user checks the item; `detail` is its `value`
 */
export default class RadioItem extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-control-help': ControlHelp,
  };

  static properties = {
    value: {type: String, useDefault: true},
    name: {type: String, useDefault: true},
    isChecked: {type: Boolean, attribute: 'is-checked'},
    disabled: {type: Boolean, reflect: true},
    help: {type: String, useDefault: true},
    // Set without a render, so without an accessor
    uid: {type: String, attribute: false, noAccessor: true},

    group: {type: Object, attribute: false, noAccessor: true},
  };

  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};

  static styles = styles;

  constructor() {
    super();
    this.group = new ContextConsumer(this, {context: radioContext, subscribe: true});
    this.uid = getUID('ring-radio-item-');
    this.value = '';
    this.isChecked = false;
    this.disabled = false;
    this.name = '';
    this.help = '';
  }

  get input() {
    return this.renderRoot.querySelector('input');
  }

  render() {
    const group = this.group.value;
    const disabled = this.disabled || group?.disabled;
    const tile = group?.tile;
    return html`<label
      part="radio"
      class=${tile
        ? 'radio tile'
        : 'radio'}
      for=${this.uid}
    ><input
        part="input"
        id=${this.uid}
        class="input"
        type="radio"
        name=${ifDefined(typeof group?.name === 'string'
          ? group.name
          : this.name)}
        .value=${this.value}
        .checked=${live(typeof group?.value !== 'string'
          ? this.isChecked
          : group.value === this.value)}
        ?disabled=${disabled}
        @change=${this.handleChange}
      /><span class="circle"></span><span class="label"><slot></slot>${tile && disabled
        ? html`<span class="unavailable">(${group.unavailableLabel})</span>`
        : nothing}${!this.help
        ? nothing
        : html`<ring-control-help>${this.help}</ring-control-help>`}</span></label>`;
  }

  handleChange() {
    const group = this.group.value;
    if (!group) {
      this.isChecked = true;
      this.dispatchEvent(new CustomEvent('change', {detail: this.value, bubbles: true, composed: true}));
    } else {
      group.radio.select(this.value);
    }
  }
}
