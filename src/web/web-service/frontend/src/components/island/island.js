import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';

import {styles} from './island.css.js';

/**
 * Displays an island: a card with an optional header (`<ring-island-header>`) and scrollable content
 * (`<ring-island-content>`).
 *
 * @slot - Island content
 */
export default class Island extends ScopedElementsMixin(LitElement) {
  static properties = {
    isNarrow: {type: Boolean, attribute: 'is-narrow', reflect: true},
    hasPaddings: {type: Boolean, attribute: false},
    // Set without a render, so without an accessor
    internals: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.isNarrow = false;
    this.hasPaddings = true;
  }

  willUpdate() {
    if (this.hasPaddings) {
      this.internals.states.delete('without-paddings');
    } else {
      this.internals.states.add('without-paddings');
    }
  }

  render() {
    return html`<slot></slot>`;
  }
}

export {default as Header} from './header';
export {default as Content} from './content';
