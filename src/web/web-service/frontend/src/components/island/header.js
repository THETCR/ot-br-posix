import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextConsumer} from '@lit/context';
import {html, LitElement} from 'lit';
import {styleMap} from 'lit/directives/style-map.js';

import {interpolateLinear} from '../global/linear-function';
import {phaseContext} from './adaptive-island-hoc';
import {styles} from './header.css.js';

const start = {
  fontSize: 24,
  lineHeight: 28,
  paddingTop: 24,
  paddingBottom: 0,
  x: 0,
  y: 0,
  spacing: 0,
};

const end = {
  fontSize: 14,
  lineHeight: 20,
  paddingTop: 16,
  paddingBottom: 8,

  // Compensation
  x: 0.4,
  y: 0.1,
  spacing: 1.09,
};

function interpolate(name, phase) {
  return interpolateLinear(start[name], end[name], phase);
}

function getTitleStyle(phase) {
  if (phase < 0) {
    return {};
  }
  if (phase < 1) {
    const scaleFont = interpolate('fontSize', phase) / 24;

    return {
      fontSize: '24px',
      transform: `translate(${interpolate('x', phase)}px, ${interpolate('y', phase)}px) scale(${scaleFont})`,
      letterSpacing: `${interpolate('spacing', phase)}px`,
    };
  }
  return {fontSize: '14px'};
}

/**
 * The header of an island. Inside an adaptive island, it shrinks as the island content is scrolled.
 *
 * @slot - Header content (the title)
 * @csspart title - The <h2> wrapping the content (with `isWrappedWithTitle`)
 */
export default class Header extends ScopedElementsMixin(LitElement) {
  static properties = {
    isWrappedWithTitle: {type: Boolean, attribute: false},
    hasBorder: {type: Boolean, attribute: 'has-border'},
    phase: {type: Number, useDefault: true},
    // Set without a render, so without an accessor
    internals: {type: Object, attribute: false, noAccessor: true},
    phaseConsumer: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.phaseConsumer = new ContextConsumer(this, {context: phaseContext, subscribe: true});
    this.isWrappedWithTitle = true;
    this.hasBorder = false;
    this.phase = -1;
  }

  // The phase of the adaptive island around, if any, wins over the property.
  get currentPhase() {
    return typeof this.phaseConsumer.value === 'number'
      ? this.phaseConsumer.value
      : this.phase;
  }

  willUpdate() {
    const phase = this.currentPhase;
    // The modifier class of the header root, which is the host.
    if (this.hasBorder || phase >= 0 && phase >= 0.5) {
      this.internals.states.add('with-bottom-border');
    } else {
      this.internals.states.delete('with-bottom-border');
    }
  }

  updated(changed) {
    super.updated(changed);
    const phase = this.currentPhase;
    // The header root is the host: its inline style is the host's.
    if (phase < 0) {
      this.style.removeProperty('line-height');
      this.style.removeProperty('padding-top');
      this.style.removeProperty('padding-bottom');
    } else {
      this.style.lineHeight = `${interpolate('lineHeight', phase)}px`;
      this.style.paddingTop = `${interpolate('paddingTop', phase)}px`;
      this.style.paddingBottom = `${interpolate('paddingBottom', phase)}px`;
    }
  }

  render() {
    if (!this.isWrappedWithTitle) {
      return html`<slot></slot>`;
    }
    return html`<h2 part="title" class="title" style=${styleMap(getTitleStyle(this.currentPhase))}><slot></slot></h2>`;
  }
}
