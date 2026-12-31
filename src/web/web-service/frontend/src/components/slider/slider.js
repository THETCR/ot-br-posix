import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextConsumer} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';

import {themeContext} from '../global/theme';
import {adjustValues, calculateMarks, calculateValue, isReversed, toPercent, toRange, validateValue} from './slider.utils';
import {styles} from './slider.css.js';

/** The `value` attribute: one number, or two comma-separated numbers for a range. */
const valueConverter = {
  // The scoped registry polyfill passes `value=${42}` on as a number
  fromAttribute: value => String(value || 0).split(',')
    .map(Number),
};

function left(percent) {
  return {left: `${percent}%`};
}

/** The value at `index`, or `fallback` past the end: 0 is a value */
function valueAt(values, index, fallback) {
  const value = values[index];
  return typeof value === 'number'
    ? value
    : fallback;
}

function stopPropagation(event) {
  event.stopPropagation();
}

function renderValue(value) {
  return value;
}

/**
 * Displays a slider. A form-associated element: it submits its value (both values of a range) under `name`.
 * The `value` attribute sets the initial value, the `value` property the current one: an array of one number, or
 * of two for a range.
 *
 * @fires change - When the user moves a thumb; `detail` is the new value
 */
export class Slider extends ScopedElementsMixin(LitElement) {
  static properties = {
    value: {type: Array, converter: valueConverter},
    min: {type: Number, useDefault: true},
    max: {type: Number, useDefault: true},
    step: {type: Number, useDefault: true},
    disabled: {type: Boolean, reflect: true},

    /** Shows a mark at every step, or at the `marks` when there are any */
    hasMarks: {type: Boolean, attribute: 'has-marks'},

    /** Custom marks: `{value, label}` */
    marks: {type: Array, attribute: false},
    areTicksShown: {type: Boolean, attribute: 'are-ticks-shown'},
    isTagShown: {type: Boolean, attribute: 'is-tag-shown'},
    renderTag: {type: Function, attribute: false},
    name: {type: String, useDefault: true},
    _draggedIndex: {type: Number, state: true},
    _isDragging: {type: Boolean, state: true},
    _formDisabled: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    activePointer: {type: Number, attribute: false, noAccessor: true},
    defaultValue: {type: Array, attribute: false, noAccessor: true},

    internals: {type: Object, attribute: false, noAccessor: true},
    theme: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  static formAssociated = true;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.theme = new ContextConsumer(this, {context: themeContext, subscribe: true});
    this.defaultValue = [];
    this.activePointer = -1;
    this.min = 0;
    this.max = 100;
    this.step = 1;
    this.disabled = false;
    this.hasMarks = false;
    this.marks = [];
    this.areTicksShown = false;
    this.isTagShown = false;
    this._draggedIndex = -1;
    this._isDragging = false;
    this._formDisabled = false;
    this.name = '';
    this.value = [0];
    this.renderTag = renderValue;
  }

  get form() {
    return this.internals.form;
  }

  get labels() {
    return this.internals.labels;
  }

  get isDisabled() {
    return this.disabled || this._formDisabled;
  }

  get isRange() {
    return this.value.length > 1;
  }

  get validValues() {
    return toRange(this.value, this.min, this.max);
  }

  get bounds() {
    return {min: this.min, max: this.max, step: this.validStep};
  }

  get validStep() {
    return this.step < 0
      ? 0
      : this.step;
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
    this.toggleState('marked', this.hasMarks || this.isTagShown);
    this.toggleState('dark', this.theme.value?.theme === 'dark');
    // Before the render: the end of a drag after it would render again
    if (this.isDisabled && this.activePointer !== -1) {
      this.stopDragging();
    }
  }

  updated() {
    const values = this.validValues;
    if (this.isRange && this.name) {
      const data = new FormData();
      for (const value of values) {
        data.append(this.name, String(value));
      }
      this.internals.setFormValue(data);
    } else {
      this.internals.setFormValue(String(values[0]));
    }
  }

  render() {
    const {min, max, validStep, isRange} = this;
    const disabled = this.isDisabled;
    const {validValues} = this;

    let markValues = [];
    if (this.hasMarks && this.marks.length) {
      markValues = this.marks.map(mark => ({...mark, value: validateValue(mark.value, min, max)}));
    } else if (this.hasMarks) {
      markValues = calculateMarks(min, max, validStep);
    }

    let tickMarks = [];
    if (this.areTicksShown) {
      tickMarks = markValues.length
        ? markValues
        : calculateMarks(min, max, validStep);
    }

    const trackStart = toPercent(isRange
      ? Math.min(...validValues)
      : min, min, max);
    const rounded = !this.areTicksShown;

    const thumbs = validValues.map((numValue, index) => {
      const style = styleMap(left(toPercent(numValue, min, max)));
      const tagContent = this.renderTag(numValue);
      return html`<div
        tabindex="0"
        aria-label="Pick value"
        role="slider"
        aria-valuemin=${min}
        aria-valuemax=${max}
        aria-valuenow=${numValue}
        data-index=${index}
        style=${style}
        class=${classMap({thumb: true, disabled, dragged: this._isDragging && this._draggedIndex === index})}
        @pointerdown=${this.handlePointerDown}
        @keydown=${this.handleKeyDown}
      ></div>${this.isTagShown
        ? html`<div style=${style} class=${classMap({tag: true, disabled})} role="tooltip" aria-label=${typeof tagContent === 'object'
          ? nothing
          : tagContent}>${tagContent}</div>`
        : nothing}`;
    });

    const marks = markValues.map(mark => html`<div
      style=${styleMap(left(toPercent(mark.value, min, max)))}
      class=${classMap({markValue: true, disabled})}
    >${typeof mark.label === 'string' || mark.label
      ? mark.label
      : mark.value}</div>`);

    const lastValue = valueAt(validValues, validValues.length - 1, min);
    const ticks = tickMarks.map(mark => {
      return html`<div class=${classMap({tick: true, active: isRange
        ? mark.value >= valueAt(validValues, 0, min) && mark.value <= lastValue
        : mark.value <= valueAt(validValues, 0, min), disabled})} style=${styleMap(left(toPercent(mark.value, min, max)))}></div>`;
    });

    return html`<div
      class="slider"
      @mousedown=${stopPropagation}
      @pointerdown=${this.handlePointerDown}
      @pointermove=${this.handlePointerMove}
      @pointerup=${this.handlePointerUp}
      @pointercancel=${this.handlePointerCancel}
      @lostpointercapture=${this.handlePointerCancel}
    ><div class=${classMap({rail: true, rounded, disabled})}></div><div
      style=${styleMap({left: `${trackStart}%`, width: `${toPercent(Math.max(...validValues), min, max) - trackStart}%`})}
      class=${classMap({track: true, rounded, disabled})}
    ></div>${thumbs}${marks}${ticks}</div>`;
  }

  handleValueChange(nextValues) {
    this.value = nextValues;
    this.dispatchEvent(new CustomEvent('change', {detail: nextValues, bubbles: true, composed: true}));
  }

  setValueAndSwap(nextValue, index) {
    const nextValues = [...this.validValues];
    nextValues[index] = nextValue;
    if (isReversed(nextValues)) {
      nextValues.reverse();
      this.renderRoot.querySelector(`[role="slider"][data-index="${nextValues.indexOf(nextValue)}"]`)?.focus();
    }
    this.handleValueChange(nextValues);
  }

  keyValue(key, current) {
    switch (key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        return Math.max(this.min, current - this.validStep);
      case 'ArrowRight':
      case 'ArrowUp':
        return Math.min(this.max, current + this.validStep);
      case 'Home':
        return this.min;
      case 'End':
        return this.max;
      default:
        return;
    }
  }

  toggleState(state, on) {
    if (on) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }

  stopDragging() {
    const pointerId = this.activePointer;
    this.activePointer = -1;
    this._draggedIndex = -1;
    this._isDragging = false;
    const slider = this.renderRoot.querySelector('.slider');
    if (typeof pointerId === 'number' && slider.hasPointerCapture(pointerId)) {
      slider.releasePointerCapture(pointerId);
    }
  }

  handleKeyDown(event) {
    if (this.isDisabled || !(event.currentTarget instanceof HTMLElement)) {
      return;
    }
    const index = Number(event.currentTarget.dataset.index);
    const nextValue = this.keyValue(event.key, valueAt(this.validValues, index, this.min));
    if (typeof nextValue !== 'number') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.setValueAndSwap(nextValue, index);
  }

  handlePointerDown(event) {
    event.stopPropagation();

    if (this.isDisabled || event.button !== 0 || !event.isPrimary || this.activePointer !== -1) {
      return;
    }

    const {index} = event.currentTarget.dataset;
    const nextValue = calculateValue(this, event.clientX, this.bounds);
    if (typeof nextValue === 'number' && !isNaN(nextValue) && typeof index !== 'string') {
      const values = this.validValues;
      const rangeIndex = Math.abs(valueAt(values, 0, this.min) - nextValue) > Math.abs(valueAt(values, 1, NaN) - nextValue)
        ? 1
        : 0;
      this._draggedIndex = this.isRange
        ? rangeIndex
        : 0;
    } else {
      this._draggedIndex = Number(index);
    }
    this.activePointer = event.pointerId;
    // The pointer events of the drag must pass the element that listens
    this.renderRoot.querySelector('.slider').setPointerCapture(event.pointerId);
    this._isDragging = true;
  }

  handlePointerUp(event) {
    if (this.isDisabled || this.activePointer !== event.pointerId) {
      return;
    }
    const nextValues = adjustValues(this.validValues, {element: this, index: this._draggedIndex, x: event.clientX}, this.bounds);
    if (isReversed(nextValues)) {
      nextValues.reverse();
    }
    this.handleValueChange(nextValues);
    this.stopDragging();
  }

  handlePointerMove(event) {
    if (this.isDisabled || this.activePointer !== event.pointerId) {
      return;
    }
    const nextValues = adjustValues(this.validValues, {element: this, index: this._draggedIndex, x: event.clientX}, this.bounds);
    if (isReversed(nextValues)) {
      nextValues.reverse();
      this._draggedIndex = !this._draggedIndex
        ? 1
        : 0;
    }
    this.handleValueChange(nextValues);
  }

  handlePointerCancel(event) {
    if (this.activePointer === event.pointerId) {
      this.stopDragging();
    }
  }
}

export default Slider;
