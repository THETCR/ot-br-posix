import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextConsumer} from '@lit/context';
import {html, LitElement, nothing} from 'lit';
import {createRef, ref} from 'lit/directives/ref.js';

import scheduleRAF from '../global/schedule-raf';
import {scrollHandlerContext} from './adaptive-island-hoc';
import {styles} from './content.css.js';

const scheduleScrollAction = scheduleRAF();

/**
 * The scrollable content of an island, with fades at the edges it can still be scrolled to.
 *
 * @slot - Content
 * @csspart scrollable-wrapper - The scrolling element
 * @fires scroll-to-bottom - When the content is scrolled to the bottom
 */
export default class Content extends ScopedElementsMixin(LitElement) {
  static properties = {
    isFadeEnabled: {type: Boolean, attribute: false},

    /** The tabindex of the scrolling element */
    scrollableTabIndex: {type: Number, attribute: 'scrollable-tab-index', useDefault: true},
    // Set without a render, so without an accessor
    isScrolledToTop: {type: Boolean, attribute: false, noAccessor: true},
    isScrolledToBottom: {type: Boolean, attribute: false, noAccessor: true},

    internals: {type: Object, attribute: false, noAccessor: true},
    onScrollFrame: {type: Function, attribute: false, noAccessor: true},
    scrollHandler: {type: Object, attribute: false, noAccessor: true},
    scrollableRef: {type: Object, attribute: false, noAccessor: true},
    resizeObserver: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  handleResize() {
    this.calculateScrollPosition();
  }

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.onScrollFrame = this.readScrollPosition.bind(this);
    this.scrollHandler = new ContextConsumer(this, {context: scrollHandlerContext, subscribe: true});
    this.scrollableRef = createRef();
    this.resizeObserver = new ResizeObserver(this.handleResize.bind(this));
    // Known only after the render, so not state: a change would render again. The host shows them as states.
    this.isScrolledToTop = false;
    this.isScrolledToBottom = false;
    this.isFadeEnabled = true;
    this.scrollableTabIndex = -1;
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.resizeObserver.disconnect();
  }

  willUpdate() {
    this.showScrollState();
  }

  // The modifier classes of the content root, which is the host.
  showScrollState() {
    // Inside an adaptive island the content has a bottom border while it is not scrolled to the bottom.
    const bottomBorder = Boolean(this.scrollHandler.value);
    this.toggleState('with-transparent-bottom-border', bottomBorder);
    this.toggleState('with-bottom-border', bottomBorder && !this.isScrolledToBottom);
    this.toggleState('with-top-fade', this.isFadeEnabled && !this.isScrolledToTop);
    this.toggleState('with-bottom-fade', this.isFadeEnabled && !this.isScrolledToBottom);
  }

  toggleState(state, on) {
    if (on) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }

  firstUpdated(changed) {
    super.firstUpdated(changed);
    this.calculateScrollPosition();
  }

  render() {
    return html`<div
      part="scrollable-wrapper"
      class="scrollableWrapper"
      tabindex=${this.scrollableTabIndex < 0
        ? nothing
        : this.scrollableTabIndex}
      ${ref(this.scrollableRef)}
      @scroll=${this.handleScroll}
    >${this.isFadeEnabled
      ? html`<div ${ref(this.observeWrapper)}><slot></slot></div>`
      : html`<slot></slot>`}</div>`;
  }

  observeWrapper(node) {
    this.resizeObserver.disconnect();
    if (node) {
      this.resizeObserver.observe(node);
    }
  }

  handleScroll() {
    if (this.isFadeEnabled) {
      this.calculateScrollPosition();
    }
  }

  calculateScrollPosition() {
    scheduleScrollAction(this.onScrollFrame);
  }

  readScrollPosition() {
    const scrollableNode = this.scrollableRef.value;
    if (!scrollableNode) {
      return;
    }
    this.scrollHandler.value?.onContentScroll(scrollableNode);
    const {scrollTop, scrollHeight, offsetHeight} = scrollableNode;
    const scrolledToTop = !scrollTop;
    const scrolledToBottom = offsetHeight + scrollTop >= scrollHeight - 16;

    if (scrolledToBottom) {
      this.dispatchEvent(new CustomEvent('scroll-to-bottom', {bubbles: true, composed: true}));
    }

    this.isScrolledToTop = scrolledToTop;
    this.isScrolledToBottom = scrolledToBottom;
    this.showScrollState();
  }
}
