import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, nothing, LitElement} from 'lit';

import LoaderCore from './loader-core';
import {styles} from './loader.css.js';

function rgb(color) {
  if (!color) {
    return;
  }
  return `rgb(${color.r}, ${color.g}, ${color.b})`;
}

/**
 * Displays a large animated loader with an optional caption. Typical use cases: page loading animation, major
 * action animation.
 *
 * @csspart canvas - The canvas animation (without `squares`)
 * @csspart squares - The squares animation (with `squares`)
 * @csspart text - The message (with `squares`)
 */
export default class Loader extends ScopedElementsMixin(LitElement) {
  static properties = {
    message: {type: String, useDefault: true},
    size: {type: Number, useDefault: true},

    /** The canvas colors; with `squares`, the first three replace --ring-loader-color-1…3 */
    colors: {type: Array, attribute: false},
    isAnimated: {type: Boolean, attribute: false},
    isDeterministic: {type: Boolean, attribute: 'is-deterministic'},
    // TODO make default in 8.0
    isSquared: {type: Boolean, attribute: 'is-squared'},
    // Set without a render, so without an accessor
    loader: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.loader = {};
    this.size = LoaderCore.defaultProps.size;
    this.isAnimated = true;
    this.isDeterministic = false;
    this.isSquared = false;
    this.message = '';
    this.colors = [];
  }

  connectedCallback() {
    super.connectedCallback();
    // shortcut: a reconnect within one frame of the disconnect runs two loops until the next stop.
    if (this.loader instanceof LoaderCore && !this.loader.isRunning && this.isAnimated) {
      this.loader.startAnimation();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.loader.destroy?.();
  }

  render() {
    if (!this.isSquared) {
      // The canvas loader appends its nodes to the shadow root itself (firstUpdated).
      return nothing;
    }
    // --ring-loader-color-1…3 from the first three colors
    const style = [0, 1, 2].flatMap(index => {
      const color = rgb(this.colors?.[index]);
      return typeof color !== 'string'
        ? []
        : [`--ring-loader-color-${index + 1}: ${color}`];
    }).join('; ');
    return html`<div part="squares" class="canvas squares" style=${style}><div class="square outer"></div><div class="square middle"></div><div class="square inner"></div></div>${this.message
      ? html`<div part="text" class="text">${this.message}</div>`
      : nothing}`;
  }

  firstUpdated() {
    if (!this.isSquared) {
      this.loader = new LoaderCore(this.renderRoot, {
        message: this.message,
        size: this.size,
        stop: !this.isAnimated,
        deterministic: this.isDeterministic,
        ...!this.colors.length
          ? {}
          : {colors: this.colors},
      });
    }
  }

  updated(changed) {
    if (!(this.loader instanceof LoaderCore) || !changed.has('isAnimated')) {
      return;
    }
    if (this.isAnimated) {
      this.loader.startAnimation();
    } else {
      this.loader.stopAnimation();
    }
  }
}
