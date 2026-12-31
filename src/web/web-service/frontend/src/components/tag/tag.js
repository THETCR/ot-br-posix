import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import closeIcon from '@jetbrains/icons/close-12px';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';

import {styles} from './tag.css.js';
import Button from '../button/button';
import Icon from '../icon/icon';

/**
 * Displays a tag.
 *
 * @slot - Tag content
 * @slot tag - An element that takes the place of the tag's <button>, such as a link (`render` in React). It gets the
 * look of the tag and holds its own content: the default slot, icon and avatar are not shown with it.
 * @csspart remove-button - The remove button (removeButtonClassName in React)
 * @fires remove - When the remove button is clicked
 */
export default class Tag extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-icon': Icon,
  };

  static properties = {

    /** Shows the remove button, which fires `remove` (onRemove in React) */
    isRemovable: {type: Boolean, attribute: 'is-removable'},
    isReadOnly: {type: Boolean, attribute: 'is-read-only'},
    disabled: {type: Boolean, reflect: true},
    isFocused: {type: Boolean, attribute: 'is-focused'},

    /** SVG source of an icon, such as an import from @jetbrains/icons */
    rgTagIcon: {type: String, attribute: 'rg-tag-icon', useDefault: true},

    /** URL of an image icon */
    icon: {type: String, useDefault: true},
    avatar: {type: String, useDefault: true},
    rgTagTitle: {type: String, attribute: 'rg-tag-title', useDefault: true},
    textColor: {type: String, attribute: 'text-color', useDefault: true},
    backgroundColor: {type: String, attribute: 'background-color', useDefault: true},
    hasOutline: {type: Boolean, attribute: 'has-outline', reflect: true},
    tagType: {type: String, attribute: 'tag-type', reflect: true, useDefault: true},
    isInteractive: {type: Boolean, attribute: false},
    _isFocused: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    internals: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.isRemovable = false;
    this.isReadOnly = false;
    this.disabled = false;
    this.isFocused = false;
    this.hasOutline = false;
    this.tagType = 'default';
    this.isInteractive = true;
    this._isFocused = false;
    this.rgTagIcon = '';
    this.icon = '';
    this.avatar = '';
    this.rgTagTitle = '';
    this.textColor = '';
    this.backgroundColor = '';
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.setDocumentClickListener(false);
    this._isFocused = false;
  }

  get tagNode() {
    return this.querySelector(':scope > [slot=tag]') || this.renderRoot.querySelector('.tag');
  }

  willUpdate(changed) {
    if (changed.has('isFocused') && typeof changed.get('isFocused') === 'boolean') {
      this._isFocused = this.isFocused;
    }
    if (this.isInteractive) {
      this.internals.states.add('interactive');
    } else {
      this.internals.states.delete('interactive');
    }
  }

  updated() {
    if (this._isFocused) {
      this.tagNode?.focus();
    }
    this.setDocumentClickListener(this._isFocused);
  }

  render() {
    const withRemove = !this.isReadOnly && this.isRemovable;
    // A class name with dashes is no valid object literal key name
    const classes = classMap({
      'ring-js-shortcuts': true,
      tag: true,
      focused: this._isFocused,
      disabled: this.disabled,
      withRemove,
    });
    const style = styleMap({backgroundColor: this.backgroundColor, color: this.textColor});
    const content = html`${this.avatar
      ? html`<span class="avatarContainer"><img alt="Avatar" class=${classMap({customIcon: !!this.icon, avatarIcon: true})} src=${this.avatar}></span>`
      : nothing}${this.rgTagIcon
      ? html`<ring-icon class="icon" title=${this.rgTagTitle || nothing} .glyph=${this.rgTagIcon}></ring-icon>`
      : nothing}${this.icon && !this.avatar
      ? html`<img alt="Icon" class="customIcon" src=${this.icon}>`
      : nothing}<span class="content"><slot></slot></span>`;

    return html`<slot name="tag" class=${classMap({focused: this._isFocused, disabled: this.disabled, withRemove})} style=${style}>${this.isInteractive
      ? html`<button type="button" class=${classes} style=${style} ?disabled=${this.disabled}>${content}</button>`
      : html`<span class=${classes} style=${style}>${content}</span>`}</slot>${withRemove
      ? html`<ring-button
        part="remove-button"
        title="Remove"
        .icon=${closeIcon}
        class="remove"
        style=${styleMap({'--ring-secondary-color': this.textColor})}
        height="M"
        @click=${this.handleRemove}
      ></ring-button>`
      : nothing}`;
  }

  setDocumentClickListener(setListener) {
    if (setListener) {
      document.addEventListener('click', this);
    } else {
      document.removeEventListener('click', this);
    }
  }

  handleEvent(event) {
    const {tagNode} = this;
    if (tagNode) {
      const [target] = event.composedPath();
      this._isFocused = target === tagNode;
    }
  }

  handleRemove() {
    this.dispatchEvent(new CustomEvent('remove', {bubbles: true, composed: true}));
  }
}
