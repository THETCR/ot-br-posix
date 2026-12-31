import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import addIcon from '@jetbrains/icons/add-20px';
import closeIcon from '@jetbrains/icons/close-12px';
import removeIcon from '@jetbrains/icons/remove-20px';
import {ContextConsumer} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {live} from 'lit/directives/live.js';

import {controlsHeightContext, getGlobalControlsHeight} from '../global/controls-height';
import getUID from '../global/get-uid';
import ControlLabel from '../control-label/control-label';
import {defaultI18nContext, i18nContext} from '../i18n/i18n-context';
import {styles} from './input.css.js';
import Button from '../button/button';
import ControlHelp from '../control-help/control-help';
import Icon from '../icon/icon';

function isSet(value) {
  return typeof value === 'string' && !!value;
}

function stretch(el) {
  el.style.height = '0'; // To know the real scrollHeight
  el.style.height = `${el.scrollHeight + 2}px`;
}

/**
 * Text input fields of varying size: an <input>, or a <textarea> with `multiline`. A form-associated element: it
 * submits `value` under `name`. The `value` attribute sets the initial (default) value, the `value` property the
 * current one.
 *
 * Not in Ring UI: with `type="number"` the input shows a minus and a plus button of touch size, which change the
 * value by `step` within `min` and `max`. `translations.decrease` and `translations.increase` name them; without
 * these the messages `decrease` and `increase` do. Enter in the input submits its form. An error or a help text
 * describes the input (`aria-describedby`), and an error marks it invalid.
 *
 * @slot before-input - Content before the input (beforeInput in React)
 * @slot after-input - Content after the input (afterInput in React)
 * @csspart input - The <input> or <textarea> (inputClassName in React)
 * @csspart clear-button - The clear button (clearButtonClassName in React)
 * @csspart container - The container of the <input> and the icons
 * @fires change - On every edit (onChange in React); `detail` is the new value
 * @fires clear - When the clear button is clicked (onClear in React)
 */
export default class Input extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-control-help': ControlHelp,
    'ring-control-label': ControlLabel,
    'ring-icon': Icon,
  };

  static properties = {
    size: {type: String, reflect: true, useDefault: true},

    /** `true` lets all shortcuts work in the input, a list of keys only these */
    enableShortcuts: {type: Array, attribute: false},
    label: {type: String, useDefault: true},
    labelType: {type: String, attribute: 'label-type', useDefault: true},

    /** An error message; an empty string marks the input invalid without a message */
    error: {type: String, reflect: true, useDefault: true},
    help: {type: String, useDefault: true},
    hasBorder: {type: Boolean, attribute: false},

    /** Shows the clear button, which fires `clear` (onClear in React) */
    isClearable: {type: Boolean, attribute: 'is-clearable'},

    /** SVG source of the icon, such as an import from @jetbrains/icons */
    icon: {type: String, useDefault: true},

    /** Overrides the controls height of the context (global configuration without one) */
    height: {type: String, useDefault: true},
    translations: {type: Object, attribute: false},
    isAutogrowEnabled: {type: Boolean, attribute: false},
    isMultiline: {type: Boolean, attribute: 'is-multiline'},
    value: {type: String, useDefault: true},
    name: {type: String, useDefault: true},
    type: {type: String, useDefault: true},
    min: {type: String, useDefault: true},
    max: {type: String, useDefault: true},
    step: {type: String, useDefault: true},
    placeholder: {type: String, useDefault: true},
    rows: {type: Number, useDefault: true},
    disabled: {type: Boolean, reflect: true},
    isReadOnly: {type: Boolean, attribute: 'is-read-only'},
    isRequired: {type: Boolean, attribute: 'is-required'},
    autocomplete: {type: String, useDefault: true},
    // The aria-label of the host (HTMLElement#ariaLabel): overrides the label/placeholder one of the <input>
    ariaLabel: {type: String, attribute: 'aria-label', useDefault: true},

    /** The role of the <input> or <textarea> (role is a native attribute of the host) */
    // ARIA of the control the input stands for (a select's combobox), forwarded to the <input> or <textarea>.
    // Properties only: as attributes they would give the host itself the role.
    controlRole: {type: String, attribute: false},
    ariaExpanded: {type: String, attribute: false},
    ariaControls: {type: String, attribute: false},
    ariaActiveDescendant: {type: String, attribute: false},
    ariaLabelledBy: {type: String, attribute: false},
    ariaOwns: {type: String, attribute: false},
    _formDisabled: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    inputId: {type: String, attribute: false, noAccessor: true},
    defaultValue: {type: String, attribute: false, noAccessor: true},
    frame: {type: Number, attribute: false, noAccessor: true},
    onFrame: {type: Function, attribute: false, noAccessor: true},

    controlsHeight: {type: Object, attribute: false, noAccessor: true},
    i18n: {type: Object, attribute: false, noAccessor: true},
    internals: {type: Object, attribute: false, noAccessor: true},
  };

  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};

  static styles = styles;

  static formAssociated = true;

  constructor() {
    super();
    this.controlsHeight = new ContextConsumer(this, {context: controlsHeightContext, subscribe: true});
    this.i18n = new ContextConsumer(this, {context: i18nContext, subscribe: true});
    this.internals = this.attachInternals();
    this.defaultValue = '';
    this.frame = 0;
    this.onFrame = this.adapt.bind(this);
    this.inputId = getUID('ring-input-');
    this.size = 'M';
    this.enableShortcuts = ['esc'];
    this.labelType = 'secondary';
    this.hasBorder = true;
    this.isClearable = false;
    this.isAutogrowEnabled = true;
    this.isMultiline = false;
    this.value = '';
    this.disabled = false;
    this.isReadOnly = false;
    this.isRequired = false;
    this._formDisabled = false;
    this.ariaLabel = '';
    this.ariaExpanded = '';
    this.label = '';
    this.error = '';
    this.help = '';
    this.icon = '';
    this.height = '';
    this.name = '';
    this.type = '';
    this.min = '';
    this.max = '';
    this.step = '';
    this.placeholder = '';
    this.autocomplete = '';
    this.controlRole = '';
    this.ariaControls = '';
    this.ariaActiveDescendant = '';
    this.ariaLabelledBy = '';
    this.ariaOwns = '';
    this.rows = 0;
    this.translations = {};
  }

  connectedCallback() {
    super.connectedCallback();
    this.frame = requestAnimationFrame(this.onFrame);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    cancelAnimationFrame(this.frame);
  }

  get form() {
    return this.internals.form;
  }

  get labels() {
    return this.internals.labels;
  }

  /** The <input> or <textarea> (inputRef in React) */
  get input() {
    return this.renderRoot.querySelector('.input');
  }

  formResetCallback() {
    this.value = this.defaultValue;
  }

  _formDisabledCallback(disabled) {
    this._formDisabled = disabled;
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    // The value before the first render is the one a form reset goes back to
    if (!this.hasUpdated) {
      this.defaultValue = this.value;
    }
    const contextHeight = this.controlsHeight.value;
    const height = this.height || (typeof contextHeight === 'function'
      ? contextHeight()
      : contextHeight || getGlobalControlsHeight());
    this.toggleState('heightS', height === 'S');
    this.toggleState('heightM', height === 'M');
    this.toggleState('heightL', height === 'L');
    this.toggleState('withIcon', !!this.icon);
    this.toggleState('borderless', !this.hasBorder);
    this.toggleState('clearable', this.isClearable);
    this.toggleState('stepper', this.isStepper);
  }

  get isStepper() {
    return this.type === 'number' && !this.isMultiline;
  }

  updated() {
    this.internals.setFormValue(this.value);
    this.adapt();
  }

  renderStepButton(direction, glyph, name, limit) {
    if (!this.isStepper) {
      return nothing;
    }
    return html`<ring-button
        class="step"
        .icon=${glyph}
        aria-label=${typeof this.translations?.[name] === 'string'
          ? this.translations[name]
          : (this.i18n.value || defaultI18nContext).translate(name)}
        ?disabled=${this.disabled || this._formDisabled || this.isReadOnly || this.isAtLimit(limit, direction)}
        @click=${direction === 1
          ? this.handleStepUp
          : this.handleStepDown}
      ></ring-button>`;
  }

  render() {
    const disabled = this.disabled || this._formDisabled;
    const id = this.inputId;
    const ariaLabel = this.ariaLabel || (this.label
      ? this.label
      : this.placeholder);
    const enabledShortcuts = Array.isArray(this.enableShortcuts)
      ? this.enableShortcuts.join(',')
      : nothing;
    const {translate} = this.i18n.value || defaultI18nContext;

    let errorOrHelp = nothing;
    if (this.error) {
      errorOrHelp = html`<div id="${id}-note" class="errorText">${this.error}</div>`;
    } else if (this.help) {
      errorOrHelp = html`<ring-control-help id="${id}-note" class="helpText">${this.help}</ring-control-help>`;
    }

    return html`${this.label
      ? html`<ring-control-label ?disabled=${disabled} type=${this.labelType}>${this.label}</ring-control-label>`
      : nothing}<div part="container" class=${this.enableShortcuts
      ? 'container ring-js-shortcuts'
      : 'container'}>${this.icon
      ? html`<ring-icon class="icon" .glyph=${this.icon}></ring-icon>`
      : nothing}<slot name="before-input"></slot>${this.renderStepButton(-1, removeIcon, 'decrease', this.min)}${this.isMultiline
      ? html`<textarea
          part="input"
          class="input"
          rows=${this.rows
            ? this.rows
            : 1}
          .value=${live(this.value)}
          ?disabled=${disabled}
          id=${id}
          placeholder=${this.placeholder || nothing}
          aria-label=${ifDefined(ariaLabel)}
          role=${this.controlRole || nothing}
          aria-expanded=${this.ariaExpanded || nothing}
          aria-controls=${this.ariaControls || nothing}
          aria-activedescendant=${this.ariaActiveDescendant || nothing}
          aria-labelledby=${this.ariaLabelledBy || nothing}
          aria-owns=${this.ariaOwns || nothing}
          data-enabled-shortcuts=${enabledShortcuts}
          name=${this.name || nothing}
          ?readonly=${this.isReadOnly}
          ?required=${this.isRequired}
          autocomplete=${this.autocomplete || nothing}
          aria-invalid=${this.error
            ? 'true'
            : nothing}
          aria-describedby=${this.error || this.help
            ? `${id}-note`
            : nothing}
          @input=${this.handleInput}
        ></textarea>`
      : html`<input
          part="input"
          class="input"
          type=${this.type || nothing}
          min=${this.min || nothing}
          max=${this.max || nothing}
          step=${this.step || nothing}
          .value=${live(this.value)}
          ?disabled=${disabled}
          id=${id}
          placeholder=${this.placeholder || nothing}
          aria-label=${ifDefined(ariaLabel)}
          role=${this.controlRole || nothing}
          aria-expanded=${this.ariaExpanded || nothing}
          aria-controls=${this.ariaControls || nothing}
          aria-activedescendant=${this.ariaActiveDescendant || nothing}
          aria-labelledby=${this.ariaLabelledBy || nothing}
          aria-owns=${this.ariaOwns || nothing}
          data-enabled-shortcuts=${enabledShortcuts}
          name=${this.name || nothing}
          ?readonly=${this.isReadOnly}
          ?required=${this.isRequired}
          autocomplete=${this.autocomplete || nothing}
          aria-invalid=${this.error
            ? 'true'
            : nothing}
          aria-describedby=${this.error || this.help
            ? `${id}-note`
            : nothing}
          @input=${this.handleInput}
          @keydown=${this.handleKeyDown}
        />`}${this.renderStepButton(1, addIcon, 'increase', this.max)}${this.isClearable && !disabled
      ? html`<ring-button
          part="clear-button"
          title=${typeof this.translations?.clear === 'string'
            ? this.translations.clear
            : translate('clear')}
          class="clear"
          .icon=${closeIcon}
          @click=${this.handleClear}
        ></ring-button>`
      : nothing}<slot name="after-input"></slot></div>${errorOrHelp}`;
  }

  /** Whether the value is at `limit` (min or max) in the direction of a step */
  isAtLimit(limit, direction) {
    return isSet(this.value) && isSet(limit) && (Number(this.value) - Number(limit)) * direction >= 0;
  }

  // The native stepUp and stepDown keep to min, max and step
  handleStep(direction) {
    const {input} = this;
    if (direction === 1) {
      input.stepUp();
    } else {
      input.stepDown();
    }
    this.value = input.value;
    this.dispatchEvent(new CustomEvent('change', {detail: this.value, bubbles: true, composed: true}));
    this.checkValue();
  }

  checkValue() {
    const {input} = this;
    this.toggleState('empty', !input || !input.value);

    if (this.isMultiline && this.isAutogrowEnabled && input && input.scrollHeight >= input.clientHeight) {
      stretch(input);
    }
  }

  adapt() {
    this.checkValue();
  }

  toggleState(state, on) {
    if (on) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }

  handleStepUp() {
    this.handleStep(1);
  }

  handleStepDown() {
    this.handleStep(-1);
  }

  handleInput(event) {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      this.value = event.target.value;
    }
    this.dispatchEvent(new CustomEvent('change', {detail: this.value, bubbles: true, composed: true}));
    this.checkValue();
  }

  // The <input> is in a shadow root, where Enter submits no form by itself
  handleKeyDown(event) {
    if (event.key === 'Enter' && !event.defaultPrevented && !event.isComposing) {
      this.form?.requestSubmit();
    }
  }

  handleClear() {
    this.dispatchEvent(new CustomEvent('clear', {bubbles: true, composed: true}));
  }
}
