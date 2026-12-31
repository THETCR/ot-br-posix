import Combokeys from 'combokeys';
import {OS} from 'sniffr';

import sniffr from '../global/sniffer';

function isScopeChain(
  scope,
) {
  return Array.isArray(scope);
}

/**
 * The element a key event comes from. Combokeys passes event.target, which a shadow root retargets to its host,
 * so the filter looks at the first element of the composed path (the focused input inside the shadow root).
 */
function getKeyTarget(e, element) {
  const [target] = e.composedPath();
  return target instanceof Element
    ? target
    : element;
}

/** element.closest() that continues past shadow roots to their hosts (a shadow input inside a .ring-js-shortcuts host) */
function closestComposed(element, selector) {
  const found = element.closest(selector);
  const root = element.getRootNode();
  return found || root.host && closestComposed(root.host, selector);
}

function getKeyboardEventType(params) {
  if ((typeof params.type !== 'string' || !params.type) && sniffr.os.name === OS.Windows) {
    const isSystemShortcut = typeof params.key === 'string'
      && (/ctrl/iu).test(params.key)
      && (/shift/iu).test(params.key)
      && (/[0-9]/u).test(params.key);

    /**
     * Windows system shortcuts (ctrl+shift+[0-9] are caught by the OS on 'keydown', so let's use 'keyup'
     */
    if (isSystemShortcut) {
      return 'keyup';
    }
  }
  return params.type;
}

function wrapScope(scopeId, options = {}) {
  return {scopeId, options};
}

class Shortcuts {
  allowShortcutsSelector = '.ring-js-shortcuts';

  rootScope = {
    scopeId: 'ROOT',
    options: {},
  };

  scopes = {};

  combokeys = new Combokeys(document.documentElement);

  wrapScope = wrapScope;

  scopeChain = [];

  constructor() {
    this.setFilter();
    this.setScope();
  }

  /**
   * Binds a handler to a shortcut
   *
   * @param params.key {string | Array.<string>) Keys to bind
   * @param params.handler {Function} Events handle
   * @param params.scope {string} Scope (optional)
   * @param params.type {string} Event type, will be passed to Combokeys (optional)
   */
  bind(params) {
    // Validated at runtime: plain JavaScript callers pass anything.
    const unchecked = params;
    if (!(unchecked instanceof Object) || !('handler' in unchecked) || typeof unchecked.handler !== 'function') {
      throw new Error('Shortcut handler should exist');
    }

    const scope = typeof params.scope === 'string'
      ? params.scope
      : this.rootScope.scopeId;
    const scopeId = !scope
      ? this.rootScope.scopeId
      : scope;
    const {key} = params;

    if (typeof key !== 'string') {
      if (!Array.isArray(key)) {
        throw new Error('Shortcut key should exist');
      }
      for (const item of key) {
        this.bind({...params, scope: scopeId, key: item});
      }

      return;
    }

    const scopeMap = this.scopes[scopeId] || {};
    this.scopes[scopeId] = scopeMap;
    scopeMap[key] = params.handler;

    this.combokeys.bind(key, (e, combo) => this.dispatcher(e, combo), getKeyboardEventType(params));
  }

  /**
   * Binds a map of shortcuts to handlers with common options
   *
   * @map {Object) Keys to handlers map
   * @options.scope {string} Scope (optional)
   * @options.type {string} Event type, will be passed to Combokeys (optional)
   */
  bindMap(map, options) {
    if (!(map instanceof Object)) {
      throw new Error('Shortcuts map shouldn\'t be empty');
    }

    for (const [key, handler] of Object.entries(map)) {
      this.bind({...options, key, handler});
    }
  }

  unbindScope(scope) {
    this.scopes[scope] = {};
  }

  getScope() {
    return this.scopeChain.slice(1);
  }

  hasScope(scopeId) {
    return this.indexOfScope(scopeId) !== -1;
  }

  /**
   * Adds a scope to the chain
   * @param scopeId id of scope to add
   * @param options options for pushing scope
   * @param options.modal whether keys should fall through this scope or not.
   * Useful for modals or overlays
   */
  pushScope(scopeId, options = {}) {
    if (scopeId) {
      const position = this.indexOfScope(scopeId);

      if (position !== -1) {
        this.scopeChain.splice(position, 1);
      }

      this.scopeChain.push(this.wrapScope(scopeId, options));
    }
  }

  popScope(scopeId) {
    if (scopeId) {
      const position = this.indexOfScope(scopeId);

      if (position !== -1) {
        return this.scopeChain.splice(position, this.scopeChain.length - 1);
      }
    }

    return;
  }

  spliceScope(scopeId) {
    if (scopeId) {
      const position = this.indexOfScope(scopeId);

      if (position !== -1) {
        this.scopeChain.splice(position, 1);
      }
    }
  }

  setScope(scope) {
    if (typeof scope === 'string' && scope || typeof scope === 'object' && scope) {
      const scopeChain = isScopeChain(scope)
        ? scope
        : [scope];

      const scopes = scopeChain.map(scopeItem => {
        if (typeof scopeItem === 'string') {
          return this.wrapScope(scopeItem);
        }
        return scopeItem;
      });

      this.scopeChain = [this.rootScope, ...scopes];
    } else {
      this.scopeChain = [this.rootScope];
    }
  }

  hasKey(key, scope) {
    return !!this.scopes[scope]?.[key];
  }

  setFilter(fn) {
    const filter = typeof fn === 'function'
      ? fn
      : (e, element, key) => this.defaultFilter(e, element, key);
    this.combokeys.stopCallback = (e, element, key) => filter(e, getKeyTarget(e, element), key);
  }

  indexOfScope(scopeId) {
    return this.scopeChain.findIndex(scope => scope.scopeId === scopeId);
  }

  reset() {
    this.scopes = {};
    this.setScope();
    this.combokeys.reset();
  }

  trigger(combo) {
    this.combokeys.trigger(combo);
  }

  // A handler prevents the default action itself; it returns whether the key goes on to the outer scope. Events
  // from Combokeys#trigger are plain objects.
  dispatcher(e, key) {
    this.dispatch(e, key);
  }

  dispatch(e, key) {
    for (let i = this.scopeChain.length - 1; i >= 0; i--) {
      const scopeInChain = this.scopeChain[i];
      if (!scopeInChain) {
        continue;
      }
      const handler = typeof key === 'string' && this.scopes[scopeInChain.scopeId]?.[key];

      if (handler && typeof key === 'string') {
        // Fall down in chain when returning true
        if (!handler(e, key, scopeInChain.scopeId)) {
          return;
        }
      }

      if (scopeInChain.options.modal) {
        return;
      }
    }
  }

  defaultFilter(e, element, key) {
    // if the element or its parents have the class "ring-js-shortcuts" then no need to stop
    if (
      !(element instanceof HTMLElement)
      || element.matches(this.allowShortcutsSelector)
      || (typeof element.dataset.enabledShortcuts !== 'string' || !element.dataset.enabledShortcuts
        ? !!closestComposed(element, this.allowShortcutsSelector)
        : typeof key === 'string' && !!key && element.dataset.enabledShortcuts.split(',').includes(key))
    ) {
      return false;
    }

    const elementContentEditableAttribute = element.contentEditable;
    const isElementContentEditable = elementContentEditableAttribute === 'true'
      || elementContentEditableAttribute === 'plaintext-only';

    // stop for input, select, textarea and content-editable elements
    return element.matches('input:not([type=checkbox]),select,textarea') || isElementContentEditable;
  }
}

export default new Shortcuts();
