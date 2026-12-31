import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextProvider} from '@lit/context';
import {html, LitElement} from 'lit';

import getUID from '../global/get-uid';
import {collapseContext} from './collapse-context';
import {collapseStyles} from './collapse.css.js';

/**
 * The "Collapse" component hides content and shows more when clicked. Put a `<ring-collapse-control>` and a
 * `<ring-collapse-content>` inside.
 *
 * `keepMounted` keeps the content rendered while collapsed (hidden via `visibility: hidden` and the `inert`
 * attribute) instead of removing it, preserving its state. Hidden form controls still participate in form
 * validation and submission — disable them while collapsed if needed.
 *
 * @slot - The control and the content
 * @fires change - When the control toggles the content; `detail` is the new `collapsed` value
 */
export default class Collapse extends ScopedElementsMixin(LitElement) {
  static properties = {
    duration: {type: Number, useDefault: true},
    isAnimationEnabled: {type: Boolean, attribute: false},
    isKeptMounted: {type: Boolean, attribute: 'is-kept-mounted'},

    /** The state: the control toggles it and fires `change` */
    isCollapsed: {type: Boolean, attribute: false},
    // Set without a render, so without an accessor
    uid: {type: String, attribute: false, noAccessor: true},

    provider: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = collapseStyles;

  constructor() {
    super();
    this.provider = new ContextProvider(this, {context: collapseContext});
    this.uid = getUID('collapse-');
    this.duration = 200;
    this.isAnimationEnabled = true;
    this.isKeptMounted = false;
    this.isCollapsed = true;
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    this.provider.setValue({
      collapsed: this.isCollapsed,
      collapse: this,
      duration: this.duration,
      isAnimationEnabled: this.isAnimationEnabled,
      keepMounted: this.isKeptMounted,
      id: this.uid,
    });
  }

  render() {
    return html`<slot></slot>`;
  }

  setCollapsed() {
    this.isCollapsed = !this.isCollapsed;
    this.dispatchEvent(new CustomEvent('change', {detail: this.isCollapsed, bubbles: true, composed: true}));
  }
}
