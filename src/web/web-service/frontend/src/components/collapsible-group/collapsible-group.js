import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import chevronDownIcon from '@jetbrains/icons/chevron-12px-down';
import chevronRightIcon from '@jetbrains/icons/chevron-12px-right';
import {html, nothing, LitElement} from 'lit';

import Collapse from '../collapse/collapse';
import CollapseContent from '../collapse/collapse-content';
import Icon from '../icon/icon';
import {styles} from './collapsible-group.css.js';

/**
 * A card with a header that expands and collapses its content.
 *
 * `keepMounted` keeps the content rendered while collapsed (hidden via `visibility: hidden` and the `inert`
 * attribute) instead of removing it, preserving its state. Hidden form controls still participate in form
 * validation and submission — disable them while collapsed if needed.
 *
 * @slot - The content
 * @slot title - The title (`title` prop in React)
 * @slot avatar - Shown before the title
 * @fires change - When the header toggles the group; `detail` is the new `expanded` value
 */
export default class CollapsibleGroup extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-collapse': Collapse,
    'ring-collapse-content': CollapseContent,
    'ring-icon': Icon,
  };

  static properties = {
    subtitle: {type: String, useDefault: true},

    /** The state: a click on the header toggles it and fires `change` */
    isExpanded: {type: Boolean, attribute: 'is-expanded'},
    isAnimationEnabled: {type: Boolean, attribute: false},
    isInteractive: {type: Boolean, attribute: false},
    isKeptMounted: {type: Boolean, attribute: 'is-kept-mounted'},

    /** Wraps the header in an <h2>–<h6> to keep the document outline */
    headingLevel: {type: Number, attribute: 'heading-level', useDefault: true},
    _isHovered: {type: Boolean, state: true},
    _isFocused: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    internals: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.isExpanded = false;
    this.isAnimationEnabled = true;
    this.isInteractive = true;
    this.isKeptMounted = false;
    this._isHovered = false;
    this._isFocused = false;
    this.subtitle = '';
    this.headingLevel = 0;
  }

  updated(changed) {
    super.updated(changed);
    this.toggleState('hovered', this._isHovered);
    this.toggleState('expanded', this.isExpanded);
    this.toggleState('focused', this._isFocused);
    const button = this.renderRoot.querySelector('.headerButton');
    if (button) {
      // An element reference, set after the render: as a binding it would need a second render
      button.ariaControlsElements = [this.renderRoot.querySelector('ring-collapse-content')];
    }
  }

  render() {
    const content = html`<span class="header"><span class="headerContent"><span class="avatarGroup"><slot name="avatar"></slot><span class="title"><slot name="title"></slot></span></span>${!this.subtitle
      ? nothing
      : html`<span class="subtitleGroup"><ring-icon class="subtitleChevron" .glyph=${chevronRightIcon} aria-hidden="true"></ring-icon><span class="subtitle">${this.subtitle}</span></span>`}</span><span class="toggle" aria-hidden="true"><ring-icon class="toggleIcon" .glyph=${this.isExpanded
      ? chevronDownIcon
      : chevronRightIcon}></ring-icon></span></span>`;
    const header = this.isInteractive
      ? html`<button
        type="button"
        class="headerButton"
        aria-expanded=${this.isExpanded}
        @click=${this.handleClick}
        @mouseenter=${this.handleMouseEnter}
        @mouseleave=${this.handleMouseLeave}
        @focus=${this.handleFocus}
        @blur=${this.handleBlur}
      >${content}</button>`
      : html`<span class="headerStatic">${content}</span>`;

    // The group drives the Collapse as a controlled component: it knows the state the header shows.
    return html`<ring-collapse
      class="collapseRoot"
      .isCollapsed=${!this.isExpanded}
      .isAnimationEnabled=${this.isAnimationEnabled}
      ?is-kept-mounted=${this.isKeptMounted}
    >${!this.headingLevel
      ? header
      : html`<div role="heading" aria-level=${this.headingLevel} class="heading">${header}</div>`}<ring-collapse-content><div class="body"><slot></slot></div></ring-collapse-content></ring-collapse>`;
  }

  toggleState(state, on) {
    if (on) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }

  handleClick() {
    this.isExpanded = !this.isExpanded;
    this.dispatchEvent(new CustomEvent('change', {detail: this.isExpanded, bubbles: true, composed: true}));
  }

  handleMouseEnter() {
    this._isHovered = true;
  }

  handleMouseLeave() {
    this._isHovered = false;
  }

  handleFocus() {
    this._isFocused = true;
  }

  handleBlur(event) {
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && event.currentTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
      return;
    }
    this._isFocused = false;
  }
}
