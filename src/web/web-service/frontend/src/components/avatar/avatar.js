import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {html, nothing, svg, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {styleMap} from 'lit/directives/style-map.js';
import {getPixelRatio} from '../global/dom';

import getUID from '../global/get-uid';
import {encodeURL, isDataURI, parseQueryString} from '../global/url';
import {fontSizes} from './avatar-info';
import {colorPairs, extractLetters, hashCode, sizesRound, sizesSquare} from './fallback-avatar';
import {styles} from './avatar.css.js';

function withParams(url, params) {
  const [urlStart = '', query] = url.split('?');
  return encodeURL(urlStart, {...parseQueryString(query), ...params});
}

/**
 * Displays an avatar: the picture at `url`, or generated initials of `username`, or `info` content. In case of
 * a loading error an empty square is displayed.
 *
 * @slot info - Markup to show in an avatar-like box instead of a picture (the `info` property takes text)
 * @csspart avatar - The <img> or <span>
 */
export default class Avatar extends ScopedElementsMixin(LitElement) {
  static properties = {
    dpr: {type: Number, useDefault: true},
    size: {type: Number, reflect: true, useDefault: true},
    subavatarSize: {type: Number, attribute: 'subavatar-size', useDefault: true},
    url: {type: String, useDefault: true},
    isRound: {type: Boolean, attribute: 'is-round', reflect: true},
    subavatar: {type: String, useDefault: true},
    username: {type: String, useDefault: true},

    /** Text to show in an avatar-like box instead of a picture */
    info: {type: String, useDefault: true},
    areParamsSkipped: {type: Boolean, attribute: 'are-params-skipped'},
    _errorUrl: {type: String, state: true},
    _hasInfoSlot: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    gradientId: {type: String, attribute: false, noAccessor: true},
  };

  static styles = styles;

  constructor() {
    super();
    this.gradientId = getUID('gradient-');
    this.dpr = getPixelRatio();
    this.size = 20;
    this.subavatarSize = 20 / 2;
    this.isRound = false;
    this.areParamsSkipped = false;
    this._errorUrl = '';
    this._hasInfoSlot = false;
    this.url = '';
    this.subavatar = '';
    this.username = '';
    this.info = '';
  }

  willUpdate() {
    // Before the first render, so that the slotchange that follows does not render again
    if (!this.hasUpdated) {
      this._hasInfoSlot = !!this.querySelector(':scope > [slot=info]');
    }
  }

  render() {
    const {size, url, dpr, isRound: round, subavatar, subavatarSize, username, info} = this;
    const sizeString = `${size}px`;
    const subavatarSizeString = `${subavatarSize}px`;
    const styleObj = styleMap({height: sizeString, width: sizeString});
    const classes = {avatar: true, round};

    if (typeof url !== 'string' || !url || this._errorUrl === url) {
      const hasInfo = this._hasInfoSlot || typeof info === 'string' && !!info;
      const infoSlot = html`<slot name="info" @slotchange=${this.handleSlotChange}>${info}</slot>`;
      const hasName = typeof username === 'string' && !!username;
      const [fromColor, toColor] = colorPairs[Math.abs(hashCode(username.toLowerCase())) % colorPairs.length];
      const sizesEntry = round
        ? sizesRound[size]
        : sizesSquare[size];
      const radius = round
        ? '50%'
        : sizesEntry.radius;

      // The generated avatar of a user without a picture, and the avatar-like box of the info
      return html`<span part="avatar" class=${classMap({...classes, empty: !username && !hasInfo})} style=${styleObj}>${hasName
        ? html`<svg viewBox=${`0 0 ${size} ${size}`} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id=${this.gradientId} x1="1" y1="1" x2="0" y2="0">
              <stop stop-color=${fromColor} offset="0"></stop>
              <stop stop-color=${toColor} offset="0.8"></stop>
            </linearGradient>
          </defs>
          <g>
            <rect fill=${`url(#${this.gradientId})`} x="0" y="0" width=${size} height=${size} rx=${radius} ry=${radius}></rect>
            <text
              x=${sizesEntry.text.x}
              y=${sizesEntry.text.y}
              font-family="var(--ring-font-family, 'Arial, Helvetica, sans-serif')"
              font-size=${sizesEntry.fontSize}
              font-weight="600"
              letter-spacing=${ifDefined(sizesEntry.letterSpacing)}
              fill="#FFFFFF"
              dominant-baseline=${ifDefined(sizesEntry.dominantBaseline)}
              text-anchor=${ifDefined(sizesEntry.textAnchor)}
              cursor="default"
            ><tspan>${extractLetters(username)}</tspan></text>
            ${sizesEntry.underscore
              ? svg`<rect fill="#FFFFFF" x=${sizesEntry.underscore.x} y=${sizesEntry.underscore.y} width=${sizesEntry.underscore.width} height=${sizesEntry.underscore.height}></rect>`
              : nothing}
            <title>${username}</title>
          </g>
        </svg>`
        : nothing}${hasInfo
        ? html`<span style=${styleMap({fontSize: `${fontSizes[size]}px`})} class="avatarInfo">${infoSlot}</span>`
        : infoSlot}</span>`;
    }

    const src = this.areParamsSkipped || isDataURI(url)
      ? url
      : withParams(url, {dpr, size});

    if (typeof subavatar === 'string' && subavatar && !isDataURI(subavatar)) {
      return html`<div><img
        part="avatar"
        @error=${this.handleError}
        @load=${this.handleSuccess}
        class=${classMap(classes)}
        style=${styleObj}
        src=${src}
        alt="User avatar"
      /><img
        @error=${this.handleError}
        @load=${this.handleSuccess}
        class="subavatar"
        style=${styleMap({borderRadius: '2px', height: subavatarSizeString, width: subavatarSizeString})}
        src=${this.areParamsSkipped
          ? subavatar
          : withParams(subavatar, {dpr, subavatarSizeString})}
        alt="Subavatar"
      /></div>`;
    }
    return html`<img
      part="avatar"
      @error=${this.handleError}
      @load=${this.handleSuccess}
      class=${classMap(classes)}
      style=${styleObj}
      src=${src}
      alt="User avatar"
    />`;
  }

  handleError() {
    this._errorUrl = this.url;
  }

  handleSuccess() {
    this._errorUrl = '';
  }

  handleSlotChange(event) {
    if (event.target instanceof HTMLSlotElement) {
      this._hasInfoSlot = !!event.target.assignedNodes().length;
    }
  }
}
