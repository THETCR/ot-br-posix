import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {ContextConsumer, ContextProvider, createContext} from '@lit/context';

import {styles} from './theme.css.js';
import {tokens as buttonTokens} from '../button/button-tokens.css.js';
import {tokens as buttonGroupTokens} from '../button-group/button-group-tokens.css.js';
import {tokens as checkboxTokens} from '../checkbox/checkbox-tokens.css.js';
import {tokens as datePickerTokens} from '../date-picker/date-picker-tokens.css.js';
import {tokens as errorBubbleTokens} from '../error-bubble/error-bubble-tokens.css.js';
import {tokens as headerTokens} from '../header/header-tokens.css.js';
import {tokens as inputSizeTokens} from '../input-size/input-size-tokens.css.js';
import {tokens as loaderTokens} from '../loader/loader-tokens.css.js';
import {tokens as loaderInlineTokens} from '../loader-inline/loader-inline-tokens.css.js';
import {tokens as popupTokens} from '../popup/popup-tokens.css.js';
import {tokens as progressBarTokens} from '../progress-bar/progress-bar-tokens.css.js';
import {tokens as tabsTokens} from '../tabs/tabs-tokens.css.js';
import {tokens as tagTokens} from '../tag/tag-tokens.css.js';
import {tokens as tooltipTokens} from '../tooltip/tooltip-tokens.css.js';
import {variables} from './variables.css.js';
import {variablesDark} from './variables-dark.css.js';

export const themeContext = createContext(Symbol.for('ring-theme'));

const darkMatcher = window.matchMedia('(prefers-color-scheme: dark)');

export function getSystemTheme() {
  return darkMatcher.matches
    ? 'dark'
    : 'light';
}

/** The page theme set with `applyTheme` on the document element, if any */
export function getPageTheme() {
  const {classList} = document.documentElement;
  if (classList.contains('ring-ui-theme-dark')) {
    return 'dark';
  }
  return classList.contains('ring-ui-theme-light')
    ? 'light'
    : '';
}

/**
 * Sets the page theme: `auto` providers without an outer provider (body-mounted services and popups included)
 * follow it instead of the system theme.
 */
export function applyTheme(theme, container = document.documentElement) {
  container.classList.toggle('ring-ui-theme-dark', theme === 'dark');
  container.classList.toggle('ring-ui-theme-light', theme === 'light');
}

export function resolveTheme(theme) {
  return theme === 'auto'
    ? getPageTheme() || getSystemTheme()
    : theme;
}

/**
 * Declares the Ring UI design tokens (light or dark) for everything inside it, and provides the theme to
 * descendants through `themeContext`. `auto` (the default) follows the nearest outer provider, else the page
 * theme (`applyTheme`), else the system theme. Ring UI elements read their tokens from the nearest provider, so an
 * application renders its content inside one.
 *
 * @slot - Themed content
 * @csspart root - The element the tokens are declared on
 */
export class ThemeProvider extends ScopedElementsMixin(LitElement) {
  static properties = {
    theme: {type: String, reflect: true, useDefault: true},
    isPassedToPopups: {type: Boolean, attribute: 'is-passed-to-popups'},
    _systemTheme: {type: String, state: true},
    _pageTheme: {type: String, state: true},
    // Set without a render, so without an accessor
    provider: {type: Object, attribute: false, noAccessor: true},
    outerTheme: {type: Object, attribute: false, noAccessor: true},
    pageThemeObserver: {type: Object, attribute: false, noAccessor: true},
  };

  // Component tokens follow the global ones: they are derived from them.
  static styles = [
    variables,
    variablesDark,
    buttonTokens,
    buttonGroupTokens,
    checkboxTokens,
    datePickerTokens,
    errorBubbleTokens,
    headerTokens,
    inputSizeTokens,
    loaderTokens,
    loaderInlineTokens,
    popupTokens,
    progressBarTokens,
    tabsTokens,
    tagTokens,
    tooltipTokens,
    styles,
  ];

  handlePageTheme() {
    this._pageTheme = getPageTheme();
  }

  constructor() {
    super();
    this.provider = new ContextProvider(this, {context: themeContext});
    // `auto` follows the nearest outer provider (the provider does not answer its own request)
    this.outerTheme = new ContextConsumer(this, {context: themeContext, subscribe: true});
    this.pageThemeObserver = new MutationObserver(this.handlePageTheme.bind(this));
    this.theme = 'auto';
    this.isPassedToPopups = false;
    this._systemTheme = getSystemTheme();
    this._pageTheme = getPageTheme();
  }

  connectedCallback() {
    super.connectedCallback();
    darkMatcher.addEventListener('change', this);
    this._pageTheme = getPageTheme();
    this.pageThemeObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    darkMatcher.removeEventListener('change', this);
    this.pageThemeObserver.disconnect();
  }

  get resolvedTheme() {
    return this.theme === 'auto'
      ? this.outerTheme.value?.theme || this._pageTheme || this._systemTheme
      : this.theme;
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    this.provider.setValue({theme: this.resolvedTheme, passToPopups: this.isPassedToPopups});
  }

  render() {
    const dark = this.resolvedTheme === 'dark';
    return html`<div part="root" class=${classMap({dark, 'ring-ui-theme-dark': dark, light: !dark})}><slot></slot></div>`;
  }

  handleEvent(event) {
    this._systemTheme = event.matches
      ? 'dark'
      : 'light';
  }
}
