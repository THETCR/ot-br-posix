import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, nothing, LitElement} from 'lit';

import createIconSVG from './icon-svg';
import {styles} from './icon.css.js';

/**
 * Displays an icon.
 *
 * @csspart glyph - The SVG
 * @csspart secondary - Layers of the SVG with class `secondary` (any classed layer is exposed by its class)
 */
export default class Icon extends ScopedElementsMixin(LitElement) {
  static properties = {
    color: {type: String, reflect: true, useDefault: true},

    /** SVG source of the icon, such as an import from @jetbrains/icons */
    glyph: {type: String, useDefault: true},
    isLoading: {type: Boolean, attribute: 'is-loading', reflect: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.color = '';
    this.glyph = '';
    this.isLoading = false;
  }

  render() {
    if (typeof this.glyph !== 'string' || !this.glyph) {
      return nothing;
    }
    return html`${createIconSVG(this.glyph)}`;
  }
}
