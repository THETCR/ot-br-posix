/**
 * @name DOM
 */

export function getStyles(element, pseudoElement) {
  return window.getComputedStyle(element, pseudoElement);
}

// Shadow-DOM aware: a node inside a connected shadow root is mounted too.
export function isMounted(node) {
  if (node === document) {
    return true;
  }

  return node instanceof Node && !!node.parentNode?.isConnected;
}

export function getRect(node) {
  if (node instanceof Range || node && isMounted(node)) {
    const {top, right, bottom, left, width, height} = node.getBoundingClientRect();
    return {top, right, bottom, left, width, height};
  }
  return {top: 0, right: 0, bottom: 0, left: 0, width: 0, height: 0};
}

export function getPixelRatio() {
  return 'devicePixelRatio' in window
    ? window.devicePixelRatio
    : 1;
}

export function getWindowHeight() {
  return window.innerHeight;
}

export function getWindowWidth() {
  return window.innerWidth;
}

export function isNodeInVisiblePartOfPage(node) {
  const {top, bottom, left, right} = getRect(node);
  return !(bottom < 0 || right < 0 || getWindowHeight() - top < 0 || getWindowWidth() - left < 0);
}

export function getDocumentScrollTop() {
  return document.documentElement.scrollTop || document.body.scrollTop;
}

export function getDocumentScrollLeft() {
  return document.documentElement.scrollLeft || document.body.scrollLeft;
}

// These take the element, and its class names as one text separated by spaces
export function addClasses(element, classes = '') {
  element.classList.add(...classes.split(/\s+/gu).filter(Boolean));
}

export function removeClasses(element, classes = '') {
  element.classList.remove(...classes.split(/\s+/gu).filter(Boolean));
}

export function toggleClasses(element, classes) {
  for (const [className, on] of Object.entries(classes)) {
    element.classList.toggle(className, on);
  }
}

export function setRootStyleProperties(properties = {}) {
  for (const [key, value] of Object.entries(properties)) {
    document.documentElement.style.setProperty(key, value);
  }
}

export function resetRootStyleProperties(properties = {}) {
  for (const key of Object.keys(properties)) {
    document.documentElement.style.removeProperty(key);
  }
}

/**
 * Adds event listeners and removes them all at once. The React version takes (el, event, handler, options);
 * here they are one object, as methods take at most three parameters.
 */
export class Listeners {
  all = new Set();

  // Returns what remove() takes. A function handler is called with the element as `this`, by the browser
  add(params) {
    params.el.addEventListener(params.event, params.handler, params.options);
    this.all.add(params);
    return params;
  }

  remove(params) {
    params.el.removeEventListener(params.event, params.handler, params.options);
    this.all.delete(params);
  }

  removeAll() {
    for (const params of this.all) {
      this.remove(params);
    }
  }
}
