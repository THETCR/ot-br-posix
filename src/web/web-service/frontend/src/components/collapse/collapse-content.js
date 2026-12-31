import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {ContextConsumer} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {styleMap} from 'lit/directives/style-map.js';

import {collapseContext, defaultCollapseContext} from './collapse-context';
import {styles} from './collapse.css.js';
import {toPx} from './utils';
import noop from '../global/noop';

function isFullyCollapsed(collapsed, initialContentHeight) {
  return collapsed && initialContentHeight <= 0;
}

/**
 * The content of a `<ring-collapse>`, animated in height.
 *
 * `minHeight` is the height of the always-visible preview of the collapsed content. The collapsed subtree is
 * inert until expanded, matching `aria-expanded`, so the preview is inert too and assistive technology will not
 * perceive it — if the preview carries essential information, expose an accessible summary outside the
 * collapsed content.
 *
 * The container keeps its place in the shadow root (rather than the host taking it): it carries the animated
 * inline style.
 *
 * @slot - The content
 * @csspart container - The animated container
 * @csspart content - The element around the content
 */
export default class CollapseContent extends ScopedElementsMixin(LitElement) {
  static properties = {
    minHeight: {type: Number, attribute: 'min-height', useDefault: true},
    _isContentShown: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    initialContentHeight: {type: Number, attribute: false, noAccessor: true},
    contentHeight: {type: Number, attribute: false, noAccessor: true},
    cleanupCollapse: {type: Function, attribute: false, noAccessor: true},
    armedFor: {type: Boolean, attribute: false, noAccessor: true},
    isArmed: {type: Boolean, attribute: false, noAccessor: true},

    consumer: {type: Object, attribute: false, noAccessor: true},
    observer: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  handleResize(entries) {
    const [entry] = entries;
    if (entry?.target.isConnected) {
      this.contentHeight = entry.contentRect.height;
      const {collapsed, duration} = this.context;
      this.container.style.setProperty('--duration', `${duration + this.contentHeight * 0.5}ms`);
      if (!collapsed) {
        this.container.style.height = toPx(this.contentHeight);
      }
    }
  }

  constructor() {
    super();
    this.consumer = new ContextConsumer(this, {context: collapseContext, subscribe: true});
    this.observer = new ResizeObserver(this.handleResize.bind(this));
    this.initialContentHeight = 0;
    // Measured after the render, so not state: a change would render again. handleResize() gives the container
    // its size, as render() does.
    this.contentHeight = 0;
    this.cleanupCollapse = noop;
    this.armedFor = false;
    this.isArmed = false;
    this.minHeight = 0;
    this._isContentShown = true;
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.observeContent();
      this.armCollapse();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.observer.disconnect();
    this.cleanupCollapse();
    this.cleanupCollapse = noop;
  }

  get context() {
    return this.consumer.value || defaultCollapseContext;
  }

  get container() {
    return this.renderRoot.querySelector('[part=container]');
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    const {collapsed, isAnimationEnabled} = this.context;
    if (!this.hasUpdated) {
      this.initialContentHeight = this.minHeight;
      this._isContentShown = !collapsed || this.minHeight > 0;
    }

    // render-phase state adjustments in React
    if (!collapsed && !this._isContentShown) {
      this._isContentShown = true;
    }

    // without a transition there is no transitionend to wait for, so hide immediately
    if (!isAnimationEnabled && this._isContentShown && isFullyCollapsed(collapsed, this.initialContentHeight)) {
      this._isContentShown = false;
    }
  }

  firstUpdated() {
    this.observeContent();
  }

  updated(changed) {
    super.updated(changed);
    const {collapsed} = this.context;
    // The effect of React depends on `collapsed` only (and the initial height, which does not change)
    if (!this.isArmed || collapsed !== this.armedFor) {
      this.armCollapse();
    }
  }

  render() {
    const {collapsed, duration, id, isAnimationEnabled, keepMounted} = this.context;
    const {minHeight} = this;

    // A custom property name is no valid object literal key name
    const style = styleMap({
      '--duration': `${duration + this.contentHeight * 0.5}ms`,
      height: toPx(collapsed
        ? this.initialContentHeight
        : this.contentHeight),
      opacity: collapsed && !minHeight
        ? 0
        : 1,
    });

    const contentVisible = this._isContentShown;

    // Interaction is blocked as soon as the panel collapses (matching aria-expanded), while visibility waits for
    // the animation to finish so the content stays painted meanwhile. This includes a minHeight preview.
    // visibility: hidden removes the fully collapsed content from the tab order and accessibility tree, but
    // descendants can override it with visibility: visible — inert cannot be escaped.
    return html`<div
      part="container"
      id=${`collapse-content-${id}`}
      class=${classMap({container: true, transition: isAnimationEnabled})}
      style=${style}
      @transitionend=${this.handleTransitionEnd}
    ><div
      part="content"
      style=${styleMap(keepMounted && !contentVisible
        ? {visibility: 'hidden'}
        : {})}
      ?inert=${collapsed}
    >${keepMounted || contentVisible
      ? html`<slot></slot>`
      : nothing}</div>${minHeight && collapsed
      ? html`<div class="fade"></div>`
      : nothing}</div>`;
  }

  observeContent() {
    const content = this.renderRoot.querySelector('[part=content]');
    if (content) {
      this.observer.observe(content);
    }
  }

  finalizeCollapse() {
    if (this.initialContentHeight <= 0) {
      this._isContentShown = !this.armedFor;
    }
  }

  // transitionend bubbles: only the container's own height transition finalizes the collapse
  handleTransitionEnd(event) {
    if (event.target === event.currentTarget && event.propertyName === 'height') {
      this.finalizeCollapse();
    }
  }

  // The fallback timer of a collapse toggle (a React effect)
  armCollapse() {
    this.cleanupCollapse();
    const {collapsed} = this.context;
    this.armedFor = collapsed;
    this.isArmed = true;
    const {container} = this;

    // fallback for suppressed or cancelled transitions (e.g. `transition: none` overrides), which emit no
    // transitionend and would otherwise leave the content interactive forever. Armed once per collapse toggle
    // from the --duration committed to the DOM — the value the running transition actually uses.
    const cssDuration = parseFloat(container?.style.getPropertyValue('--duration') || '');
    // 100 ms margin for the hide fallback timer, so it fires only if transitionend never did
    const fallbackTimeout = window.setTimeout(function finalizeCollapse(host) {
      host.finalizeCollapse();
    }, (Number.isNaN(cssDuration)
      ? 0
      : cssDuration) + 100, this);

    this.cleanupCollapse = () => {
      window.clearTimeout(fallbackTimeout);
    };
  }
}
