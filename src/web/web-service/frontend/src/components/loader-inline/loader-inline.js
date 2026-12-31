import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';

import {loaderStyles, styles} from './loader-inline.css.js';

/**
 * Displays a small animated loader, shown inline with text.
 *
 * @slot - Text shown after the loader
 * @csspart loader - The loader
 * @csspart children - The wrapper of the slotted text, hidden without text
 */
export default class LoaderInline extends ScopedElementsMixin(LitElement) {
  static properties = {
    _hasChildren: {type: Boolean, state: true},
  };

  static styles = [loaderStyles, styles];

  constructor() {
    super();
    this._hasChildren = false;
  }

  willUpdate() {
    // Before the first render, so that the slotchange that follows does not render again
    if (!this.hasUpdated) {
      this._hasChildren = !!this.childNodes.length;
    }
  }

  render() {
    return html`<div part="loader" class="loader"></div><span
      part="children"
      class="children"
      ?hidden=${!this._hasChildren}
    ><slot @slotchange=${this.handleSlotChange}></slot></span>`;
  }

  handleSlotChange(event) {
    if (event.target instanceof HTMLSlotElement) {
      this._hasChildren = !!event.target.assignedNodes().length;
    }
  }
}
