import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextProvider, createContext} from '@lit/context';
import {html, LitElement} from 'lit';

import {getTranslations, setTranslations, translate} from './i18n';
import {styles} from './i18n-context.css.js';

/** Consumers without a holder above them use `defaultI18nContext`. */
export const i18nContext = createContext(Symbol.for('ring-i18n'));

export const defaultI18nContext = {
  messages: getTranslations(),
  translate,
};

/**
 * Provides localised messages to the elements inside it through `i18nContext`, and passes them to the i18n
 * singleton (`setTranslations`) for code outside of elements.
 *
 * @slot - The localised content
 */
export class I18nContextHolder extends ScopedElementsMixin(LitElement) {
  static properties = {
    messages: {type: Object, attribute: false},
    // Set without a render, so without an accessor
    provider: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.provider = new ContextProvider(this, {context: i18nContext});
    this.messages = getTranslations();
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    this.provider.setValue({messages: this.messages, translate});
  }

  updated(changed) {
    if (changed.has('messages')) {
      setTranslations(this.messages);
    }
  }

  render() {
    return html`<slot></slot>`;
  }
}
