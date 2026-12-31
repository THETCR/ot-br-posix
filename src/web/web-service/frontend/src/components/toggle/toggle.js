import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {live} from 'lit/directives/live.js';

import ControlHelp from '../control-help/control-help';
import {styles} from './toggle.css.js';

function hasContent(node) {
  return node instanceof Element || !!(node.textContent || '').trim();
}

/**
 * Displays a checkbox as an animated on/off toggle. A form-associated element: it submits `value` under `name`
 * while checked. The `checked` attribute sets the initial (default) state, the `checked` property the current one.
 *
 * @slot - Label content
 * @csspart toggle - The <label> root
 * @csspart input - The native <input type="checkbox">
 * @fires change - When the user toggles the switch; `detail` is the new `checked` value
 * @fires transition-end - When the switch finishes its transition
 */
export default class Toggle extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-control-help': ControlHelp,
  };

  static properties = {
    size: {type: String, reflect: true, useDefault: true},
    leftLabel: {type: String, attribute: 'left-label', useDefault: true},
    help: {type: String, useDefault: true},
    name: {type: String, useDefault: true},
    value: {type: String, useDefault: true},
    isChecked: {type: Boolean, attribute: 'is-checked'},
    disabled: {type: Boolean, reflect: true},
    isRequired: {type: Boolean, attribute: 'is-required'},
    _formDisabled: {type: Boolean, state: true},
    _hasLabel: {type: Boolean, state: true},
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
    this.size = 'size16';
    this.value = 'on';
    this.isChecked = false;
    this.disabled = false;
    this.isRequired = false;
    this._formDisabled = false;
    this._hasLabel = false;
    this.leftLabel = '';
    this.help = '';
    this.name = '';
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

  formResetCallback() {
    this.isChecked = this.defaultChecked;
  }

  formDisabledCallback(disabled) {
    this._formDisabled = disabled;
  }

  willUpdate() {
    // The state before the first render is the one a form reset goes back to
    if (!this.hasUpdated) {
      this.defaultChecked = this.isChecked;
      // So that the slotchange that follows does not render again
      this._hasLabel = [...this.childNodes].some(hasContent);
    }
  }

  updated() {
    // FormData without the value: the entry is left out
    this.internals.setFormValue(this.isChecked
      ? this.value
      : new FormData());
    const input = this.renderRoot.querySelector('input');
    if (this.isRequired && !this.isChecked && input) {
      this.internals.setValidity({valueMissing: true}, input.validationMessage, input);
    } else {
      this.internals.setValidity({});
    }
  }

  render() {
    const disabled = this.disabled || this._formDisabled;
    const help = !this.help
      ? nothing
      : html`<ring-control-help class="help">${this.help}</ring-control-help>`;

    // The label wrapper is rendered only when there is label content, like `children &&` in React.
    return html`<label part="toggle" class=${classMap({[this.size]: true, toggle: true, disabled})}>${!this.leftLabel
      ? nothing
      : html`<span class="leftLabel">${this.leftLabel}${help}</span>`}<span class="switchWrapper"><input
      part="input"
      type="checkbox"
      class="input"
      name=${this.name || nothing}
      .value=${this.value}
      .checked=${live(this.isChecked)}
      ?disabled=${disabled}
      ?required=${this.isRequired}
      @change=${this.handleChange}
    /><span class="switch" @transitionend=${this.handleTransitionEnd}></span></span><div class="label" ?hidden=${!this._hasLabel}><slot @slotchange=${this.handleSlotChange}></slot>${help}</div></label>`;
  }

  handleChange(event) {
    if (event.target instanceof HTMLInputElement) {
      this.isChecked = event.target.checked;
    }
    this.dispatchEvent(new CustomEvent('change', {detail: this.isChecked, bubbles: true, composed: true}));
  }

  handleTransitionEnd(event) {
    this.dispatchEvent(new TransitionEvent('transition-end', event));
  }

  handleSlotChange(event) {
    if (event.target instanceof HTMLSlotElement) {
      this._hasLabel = event.target.assignedNodes().some(hasContent);
    }
  }
}
