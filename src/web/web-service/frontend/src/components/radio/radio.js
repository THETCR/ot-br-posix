import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextProvider} from '@lit/context';
import {html, LitElement} from 'lit';

import getUID from '../global/get-uid';
import RadioItem, {radioContext} from './radio-item';
import {groupStyles} from './radio.css.js';

/**
 * A group of `<ring-radio-item>` elements with one selected value. A form-associated element: it submits the
 * selected value under `name`. The `value` attribute sets the initial value, the `value` property the current one;
 * without a value, the item with the `checked` attribute is selected.
 *
 * Not in Ring UI: `appearance="tile"` shows the items as a row of boxes, for a choice such as a size. A disabled
 * item is struck through and gets `unavailable-label` as text for assistive technology.
 *
 * @slot - The `<ring-radio-item>` elements
 * @fires change - When the user selects an item; `detail` is its value
 */
export default class Radio extends ScopedElementsMixin(LitElement) {
  static properties = {
    name: {type: String, useDefault: true},
    value: {type: String, useDefault: true},
    disabled: {type: Boolean, reflect: true},
    appearance: {type: String, reflect: true, useDefault: true},
    unavailableLabel: {type: String, attribute: 'unavailable-label', useDefault: true},
    _formDisabled: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    defaultValue: {type: String, attribute: false, noAccessor: true},

    internals: {type: Object, attribute: false, noAccessor: true},
    provider: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = groupStyles;

  static formAssociated = true;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.provider = new ContextProvider(this, {context: radioContext});
    this.defaultValue = '';
    this.name = getUID('ring-radio-');
    this.disabled = false;
    this.unavailableLabel = 'unavailable';
    this._formDisabled = false;
    // Without a role the `aria-label` or `aria-labelledby` of the group names nothing
    this.internals.role = 'radiogroup';
    this.value = '';
    this.appearance = '';
  }

  get form() {
    return this.internals.form;
  }

  get labels() {
    return this.internals.labels;
  }

  get items() {
    return Array.from(this.querySelectorAll('ring-radio-item')).filter(item => item instanceof RadioItem);
  }

  formResetCallback() {
    this.value = this.defaultValue;
  }

  formDisabledCallback(disabled) {
    this._formDisabled = disabled;
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    // The value before the first render is the one a form reset goes back to
    if (!this.hasUpdated) {
      this.defaultValue = this.value;
    }
    this.provider.setValue({
      name: this.name,
      value: this.value,
      disabled: this.disabled || this._formDisabled,
      radio: this,
      tile: this.appearance === 'tile',
      unavailableLabel: this.unavailableLabel,
    });
  }

  updated() {
    // FormData without the value: the entry is left out
    this.internals.setFormValue(this.value || this.items.find(item => item.isChecked)?.value || new FormData());
  }

  render() {
    return html`<slot @keydown=${this.handleKeyDown}></slot>`;
  }

  select(value) {
    this.value = value;
    this.dispatchEvent(new CustomEvent('change', {detail: value, bubbles: true, composed: true}));
  }

  // Each item's input is alone in its shadow root, so the group moves the selection with the arrow keys.
  handleKeyDown(event) {
    let step = 0;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      step = 1;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      step = -1;
    }
    const items = this.items.filter(item => !item.disabled);
    const current = event.target instanceof RadioItem
      ? items.indexOf(event.target)
      : -1;
    if (!step || current === -1 || this.disabled) {
      return;
    }
    event.preventDefault();
    const next = items.at((current + step) % items.length);
    if (next) {
      next.focus();
      this.select(next.value);
    }
  }
}
