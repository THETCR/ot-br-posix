import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import chevronDown from '@jetbrains/icons/chevron-down';
import chevron12pxDown from '@jetbrains/icons/chevron-12px-down';
import {ContextConsumer} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';

import {controlsHeightContext, getGlobalControlsHeight} from '../global/controls-height';
import {handleLinkClick} from '../link/clickable-link';
import {getButtonClasses} from './button.classes';
import {styles} from './button.css.js';
import {buttonStyles as buttonGroupStyles} from '../button-group/button-group.css.js';
import Icon from '../icon/icon';

function hasGlyph(glyph) {
  return typeof glyph === 'string' && !!glyph;
}

// Elements and text are children; JSX drops whitespace-only text, and comments (Lit's markers) render nothing.
function hasContent(nodes) {
  return nodes.some(node => node instanceof Element || node instanceof Text && !!node.data.trim());
}

/**
 * A component for displaying variously styled buttons. With `href`, renders a link that looks like a button.
 *
 * @slot - Button label
 * @csspart button - The <button> or <a>
 * @csspart icon - The icon (iconClassName in React)
 * @csspart icon-right - The icon to the right (iconRightClassName in React)
 * @fires conditional-click - With `href`, on every click; `detail.isPlainLeft` tells whether it was a plain left click
 * @fires plain-left-click - With `href`, on a plain left click; cancel it to prevent the navigation
 */
export default class Button extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-icon': Icon,
  };

  static properties = {

    /** Overrides the controls height of the context (global configuration without one) */
    height: {type: String, reflect: true, useDefault: true},
    isActive: {type: Boolean, attribute: 'is-active', reflect: true},
    isDanger: {type: Boolean, attribute: 'is-danger', reflect: true},
    isDelayed: {type: Boolean, attribute: 'is-delayed', reflect: true},
    isLoaderShown: {type: Boolean, attribute: 'is-loader-shown', reflect: true},
    isPrimary: {type: Boolean, attribute: 'is-primary', reflect: true},
    isSuccess: {type: Boolean, attribute: 'is-success', reflect: true},
    isError: {type: Boolean, attribute: 'is-error', reflect: true},
    isSecondary: {type: Boolean, attribute: 'is-secondary', reflect: true},
    isGhost: {type: Boolean, attribute: 'is-ghost', reflect: true},
    isTransparent: {type: Boolean, attribute: 'is-transparent', reflect: true},
    isShort: {type: Boolean, attribute: 'is-short', reflect: true},

    /** Link-like button */
    isInline: {type: Boolean, attribute: 'is-inline'},

    /** A button with an icon is link-like too */
    isIconInline: {type: Boolean, attribute: false},
    isDropdown: {type: Boolean, attribute: 'is-dropdown', reflect: true},
    disabled: {type: Boolean, reflect: true},

    /** SVG source of the icon, such as an import from @jetbrains/icons */
    icon: {type: String, useDefault: true},
    iconRight: {type: String, attribute: 'icon-right', useDefault: true},
    href: {type: String, useDefault: true},
    target: {type: String, useDefault: true},
    rel: {type: String, useDefault: true},
    download: {type: String, useDefault: true},
    type: {type: String, useDefault: true},
    // The aria-label of the host (HTMLElement#ariaLabel), forwarded to the <button> or <a>
    ariaLabel: {type: String, attribute: 'aria-label', useDefault: true},

    /** The role of the <button> or <a> (role is a native attribute of the host) */
    // ARIA of the control the button stands for (a select's combobox), forwarded to the <button> or <a>.
    // Properties only: as attributes they would give the host itself the role.
    controlRole: {type: String, attribute: false},
    ariaExpanded: {type: String, attribute: false},
    ariaControls: {type: String, attribute: false},
    ariaActiveDescendant: {type: String, attribute: false},
    ariaLabelledBy: {type: String, attribute: false},
    // The aria-current of the host, forwarded to the <button> or <a>
    ariaCurrent: {type: String, attribute: 'aria-current', useDefault: true},
    _hasChildren: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    controlsHeight: {type: Object, attribute: false, noAccessor: true},
    internals: {type: Object, attribute: false, noAccessor: true},
  };

  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};

  static styles = [styles, buttonGroupStyles];

  static formAssociated = true;

  constructor() {
    super();
    this.controlsHeight = new ContextConsumer(this, {context: controlsHeightContext, subscribe: true});
    this.isActive = false;
    this.isDanger = false;
    this.isDelayed = false;
    this.isLoaderShown = false;
    this.isPrimary = false;
    this.isSuccess = false;
    this.isError = false;
    this.isSecondary = false;
    this.isGhost = false;
    this.isTransparent = false;
    this.isShort = false;
    this.isDropdown = false;
    this.disabled = false;
    this.type = 'button';
    this.ariaLabel = '';
    this.ariaExpanded = '';
    this.ariaCurrent = '';
    this._hasChildren = false;
    this.internals = this.attachInternals();
    this.height = '';
    this.icon = '';
    this.iconRight = '';
    this.href = '';
    this.target = '';
    this.rel = '';
    this.download = '';
    this.controlRole = '';
    this.ariaControls = '';
    this.ariaActiveDescendant = '';
    this.ariaLabelledBy = '';
    this.isInline = false;
    this.isIconInline = true;
  }

  /** The form the button submits or resets */
  get form() {
    return this.internals.form;
  }

  willUpdate() {
    // Before the first render, so that the slotchange that follows does not change the classes
    if (!this.hasUpdated) {
      this._hasChildren = hasContent([...this.childNodes]);
    }
  }

  render() {
    const isInline = this.isInline || this.isIconInline && hasGlyph(this.icon);
    const isDisabled = this.disabled || this.isLoaderShown;
    const contextHeight = this.controlsHeight.value;
    const classes = classMap(getButtonClasses({
      active: this.isActive,
      disabled: this.disabled,
      loader: this.isLoaderShown,
      primary: this.isPrimary,
      success: this.isSuccess,
      error: this.isError,
      secondary: this.isSecondary,
      ghost: this.isGhost,
      transparent: this.isTransparent,
      short: this.isShort,
      inline: isInline,
      danger: this.isDanger,
      delayed: this.isDelayed,
      icon: this.icon,
      iconRight: this.iconRight,
      height: this.height || (typeof contextHeight === 'function'
        ? contextHeight()
        : contextHeight || getGlobalControlsHeight()),
      hasChildren: this._hasChildren,
    }));

    const content = html`${this.isLoaderShown && !isInline
      ? html`<div class="loaderBackground"></div>`
      : nothing}${hasGlyph(this.icon)
      ? html`<ring-icon part="icon" class="icon" .glyph=${this.icon}></ring-icon>`
      : nothing}<slot @slotchange=${this.handleSlotChange}></slot>${hasGlyph(this.iconRight)
      ? html`<ring-icon part="icon-right" class="iconRight" .glyph=${this.iconRight}></ring-icon>`
      : nothing}${this.isDropdown
      ? html`<ring-icon class="dropdownIcon" .glyph=${isInline
        ? chevron12pxDown
        : chevronDown}></ring-icon>`
      : nothing}`;
    const title = this.title || nothing;

    // A disabled link loses its link props, so it renders a button
    if (this.href && !isDisabled) {
      return html`<a
        part="button"
        class=${classes}
        href=${this.href}
        target=${this.target || nothing}
        rel=${this.rel || nothing}
        download=${this.download || nothing}
        title=${title}
        aria-label=${this.ariaLabel || nothing}
        role=${this.controlRole || nothing}
        aria-expanded=${this.ariaExpanded || nothing}
        aria-controls=${this.ariaControls || nothing}
        aria-activedescendant=${this.ariaActiveDescendant || nothing}
        aria-labelledby=${this.ariaLabelledBy || nothing}
        aria-current=${this.ariaCurrent || nothing}
        @click=${this.handleLinkClick}
      >${content}</a>`;
    }

    return html`<button
      part="button"
      class=${classes}
      type=${this.type}
      ?disabled=${isDisabled}
      title=${title}
      aria-label=${this.ariaLabel || nothing}
      role=${this.controlRole || nothing}
      aria-expanded=${this.ariaExpanded || nothing}
      aria-controls=${this.ariaControls || nothing}
      aria-activedescendant=${this.ariaActiveDescendant || nothing}
      aria-labelledby=${this.ariaLabelledBy || nothing}
      aria-current=${this.ariaCurrent || nothing}
      @click=${this.handleButtonClick}
    >${content}</button>`;
  }

  handleSlotChange(event) {
    if (event.target instanceof HTMLSlotElement) {
      this._hasChildren = hasContent(event.target.assignedNodes());
    }
  }

  handleLinkClick(event) {
    handleLinkClick(this, event);
  }

  // The <button> is in the shadow root, so it cannot submit or reset the host's form itself.
  handleButtonClick() {
    const {form} = this.internals;
    if (!form) {
      return;
    }
    if (this.type === 'submit') {
      form.requestSubmit();
    } else if (this.type === 'reset') {
      form.reset();
    }
  }
}
