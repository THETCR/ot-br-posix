import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import menuIcon from '@jetbrains/icons/menu-20px';
import {ContextRoot} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';

import Dialog from '../dialog/dialog';
import {ThemeProvider} from '../global/theme';
import HeaderIcon from './header-icon';
import {styles} from './header.css.js';

// Below the middle screen of global.css.js
const narrowScreen = window.matchMedia('(max-width: 959px)');

/**
 * Displays a configurable page header: a `<header>` (`role="banner"`) with the children. The header provides
 * its theme (by default `auto`: the surrounding theme) to the children.
 *
 * Children: links, `<ring-header-logo>`, `<ring-header-links>` (vertical header only) and a `<ring-header-tray>`
 * with `<ring-header-icon>`, `<ring-header-services>`/`<ring-smart-services>` and `<ring-profile>`/
 * `<ring-smart-profile>`.
 *
 * Not in Ring UI: children with `slot="nav"` are the navigation links. They stand between the logo and the tray.
 * On screens narrower than 960 px the header shows a menu button instead, which opens them in a drawer; the drawer
 * closes on Esc, on a click beside it and on a click on a link.
 *
 * @slot - The content of the header
 * @slot nav - The navigation links
 * @csspart header - The <header> (className in React)
 */
export default class Header extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-dialog': Dialog,
    'ring-header-icon': HeaderIcon,
    'ring-theme-provider': ThemeProvider,
  };

  static properties = {

    /** Adds padding before the first and after the last child; only takes effect when vertical is false */
    isSpaced: {type: Boolean, attribute: false},
    theme: {type: String, reflect: true, useDefault: true},
    isVertical: {type: Boolean, attribute: 'is-vertical', reflect: true},

    /** The name of the menu button and of the drawer */
    menuLabel: {type: String, attribute: 'menu-label', useDefault: true},
    _isNarrow: {type: Boolean, state: true},
    _isMenuOpen: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    observer: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    // Links that come or go later
    this.observer = new MutationObserver(this.handleMutation.bind(this));
    this.isSpaced = true;
    this.theme = 'auto';
    this.isVertical = false;
    this.menuLabel = 'Menu';
    this._isNarrow = narrowScreen.matches;
    this._isMenuOpen = false;
    // The children ask for the theme before the provider in the shadow root exists
    new ContextRoot().attach(this);
  }

  connectedCallback() {
    super.connectedCallback();
    narrowScreen.addEventListener('change', this);
    this.handleScreenChange();
    this.observer.observe(this, {childList: true});
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    narrowScreen.removeEventListener('change', this);
    this.observer.disconnect();
  }

  handleMutation() {
    this.requestUpdate();
  }

  // A chosen link closes the drawer
  handleNavClick(event) {
    const link = event.target.closest('[slot="nav"]');
    // A click beside the text of a link, in the row of the drawer: the whole row is the link
    const [origin] = event.composedPath();
    if (origin === link) {
      // Its own click takes the place of this one, so that the link hears one click
      event.stopPropagation();
      link.shadowRoot?.querySelector('a, button')?.click();
      return;
    }
    this.closeMenu();
  }

  render() {
    const {isSpaced: spaced, theme, isVertical: vertical} = this;
    const inDrawer = this._isNarrow && !vertical && !!this.navLinks.length;

    const nav = html`<nav aria-label=${this.menuLabel} class=${inDrawer
      ? 'drawer'
      : nothing}><div style="display: contents" role="presentation" @click=${{handleEvent: this.handleNavClick.bind(this), capture: true}}><slot name="nav"></slot></div></nav>`;

    return html`<ring-theme-provider theme=${theme}><header part="header" class=${classMap({
      header: !vertical,
      headerVertical: vertical,
      headerSpaced: spaced && !vertical,
      headerWithMenu: inDrawer,
    })}><slot></slot>${inDrawer
      ? html`<ring-header-icon
        class="menu"
        .icon=${menuIcon}
        aria-label=${this.menuLabel}
        .ariaExpanded=${this._isMenuOpen
          ? 'true'
          : 'false'}
        @click=${this.openMenu}
      ></ring-header-icon>`
      : nav}</header>${inDrawer
      ? html`<ring-dialog
        drawer="end"
        label=${this.menuLabel}
        ?is-shown=${this._isMenuOpen}
        is-focus-trapped
        is-overlay-clickable
        is-close-button-shown
        is-close-button-inside
        @close-attempt=${this.closeMenu}
      >${nav}</ring-dialog>`
      : nothing}</ring-theme-provider>`;
  }

  get navLinks() {
    return [...this.children].filter(child => child.slot === 'nav');
  }

  openMenu() {
    this._isMenuOpen = true;
  }

  closeMenu() {
    this._isMenuOpen = false;
  }

  handleEvent() {
    this.handleScreenChange();
  }

  handleScreenChange() {
    this._isNarrow = narrowScreen.matches;
    if (!this._isNarrow) {
      this._isMenuOpen = false;
    }
  }
}

