import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import checkmarkIcon from '@jetbrains/icons/checkmark-12px';
import minusIcon from '@jetbrains/icons/remove-12px';
import {html, nothing, LitElement} from 'lit';
import {live} from 'lit/directives/live.js';

import ControlHelp from '../control-help/control-help';
import Icon from '../icon/icon';
import {styles} from './checkbox.css.js';

/**
 * Displays a checkbox. A form-associated element: it submits `value` under `name` while checked.
 * The `checked` attribute sets the initial (default) state, the `checked` property the current one.
 *
 * @slot - Label content, used when `label` is not set
 * @csspart container - The <label> root
 * @csspart input - The native <input type="checkbox">
 * @csspart cell - The visible box
 * @csspart label - The label text wrapper
 * @fires change - When the user toggles the checkbox; `detail` is the new `checked` value
 */
export default class Checkbox extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-control-help': ControlHelp,
    'ring-icon': Icon,
  };

  static properties = {
    label: {type: String, useDefault: true},
    name: {type: String, useDefault: true},
    value: {type: String, useDefault: true},
    isChecked: {type: Boolean, attribute: 'is-checked'},
    disabled: {type: Boolean, reflect: true},
    isRequired: {type: Boolean, attribute: 'is-required'},
    isIndeterminate: {type: Boolean, attribute: 'is-indeterminate'},
    help: {type: String, useDefault: true},
    // The aria-label of the host (HTMLElement#ariaLabel), forwarded to the <input>
    ariaLabel: {type: String, attribute: 'aria-label', useDefault: true},
    // The ids of the elements beside the host that name the checkbox, such as the row of a table
    ariaLabelledby: {type: String, attribute: 'aria-labelledby', useDefault: true},
    _formDisabled: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    defaultChecked: {type: Boolean, attribute: false, noAccessor: true},

    internals: {type: Object, attribute: false, noAccessor: true},
  };

  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};

  static styles = styles;

  static formAssociated = true;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.defaultChecked = false;
    this.value = 'on';
    this.isChecked = false;
    this.disabled = false;
    this.isRequired = false;
    this.isIndeterminate = false;
    this._formDisabled = false;
    this.ariaLabel = '';
    this.ariaLabelledby = '';
    this.label = '';
    this.name = '';
    this.help = '';
  }

  get form() {
    return this.internals.form;
  }

  get labels() {
    return this.internals.labels;
  }

  get validity() {
    return this.internals.validity;
  }

  get input() {
    return this.renderRoot.querySelector('input');
  }

  formResetCallback() {
    this.isChecked = this.defaultChecked;
  }

  _formDisabledCallback(disabled) {
    this._formDisabled = disabled;
  }

  willUpdate() {
    // The state before the first render is the one a form reset goes back to
    if (!this.hasUpdated) {
      this.defaultChecked = this.isChecked;
    }
  }

  updated() {
    // FormData without the value: the entry is left out
    this.internals.setFormValue(this.isChecked
      ? this.value
      : new FormData());
    const {input} = this;
    // An id names nothing across a shadow root; an element reference to the tree around the host does
    const root = this.getRootNode();
    const named = (this.ariaLabelledby || '').split(/\s+/u).map(id => id && root.getElementById?.(id))
      .filter(Boolean);
    if (input) {
      input.ariaLabelledbyElements = named;
    }
    if (this.isRequired && !this.isChecked && input) {
      this.internals.setValidity({valueMissing: true}, input.validationMessage, input);
    } else {
      this.internals.setValidity({});
    }
  }

  render() {
    return html`<label
      part="container"
      class="checkbox"
    ><input
        part="input"
        type="checkbox"
        class="input"
        name=${this.name || nothing}
        .value=${this.value}
        .checked=${live(this.isChecked)}
        .indeterminate=${this.isIndeterminate}
        ?disabled=${this.disabled || this._formDisabled}
        ?required=${this.isRequired}
        aria-label=${this.ariaLabel || nothing}
        @change=${this.handleChange}
      /><div class="cellWrapper"><span part="cell" class="cell"><ring-icon .glyph=${checkmarkIcon} class="check icon"></ring-icon><ring-icon .glyph=${minusIcon} class="minus icon"></ring-icon></span></div><span part="label" class="label">${!this.label
        ? html`<slot></slot>`
        : this.label}${!this.help
        ? nothing
        : html`<ring-control-help>${this.help}</ring-control-help>`}</span></label>`;
  }

  handleChange(event) {
    if (event.target instanceof HTMLInputElement) {
      this.isChecked = event.target.checked;
    }
    this.dispatchEvent(new CustomEvent('change', {detail: this.isChecked, bubbles: true, composed: true}));
  }
}
