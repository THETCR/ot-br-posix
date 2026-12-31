import {css} from 'lit';

import {resetButton} from '../global/global.css.js';
import {styles as scrollableSectionStyles} from '../scrollable-section/scrollable-section.css.js';

// header.css. The :root/:host and dark-theme custom properties are in header-tokens.css.js.
// The header's children are slotted (.header > * is ::slotted(*)); the elements of the header folder carry the rules
// of their own classes (.logo, .tray, .icon, .profile). .headerVertical tells them that they are in a vertical
// header through the inherited --ring-header custom property, which they read with @container style().

// .logo and .tray: also declared for the slotted children, where they must win over .header > * as in React
export const logoRules = css`
  display: inline-flex;
  align-items: center;

  height: calc(var(--ring-unit) * 8);

  /* The logos of the label take the text colour */
  color: var(--ring-text-color);

  line-height: normal;
`;

export const trayRules = css`
  align-items: flex-end;

  margin-left: auto;
  padding: 0 0 var(--ring-header-compensate);
`;

// <ring-header>: the <header> in the shadow root (inside a <ring-theme-provider>)
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  .header {
    --ring-header: horizontal;
    --ring-header-compensate: 3px;
    --ring-header-compensated: calc(calc(var(--ring-unit) * 8) - var(--ring-header-compensate));

    display: flex;
    overflow: hidden;
    align-items: center;

    box-sizing: border-box;
    height: calc(var(--ring-unit) * 8);

    color: var(--ring-text-color);

    background-color: var(--ring-navigation-background-color);

    line-height: var(--ring-header-compensated);

    & ::slotted(*) {
      display: inline-block;

      box-sizing: border-box;
      height: calc(var(--ring-unit) * 8);
      padding: 0 calc(var(--ring-unit) * 1.5) var(--ring-header-compensate);
    }

    /* .logo and .tray come after .header > * in React */
    & ::slotted(ring-header-logo) {
      ${logoRules}
    }

    & ::slotted(ring-header-tray) {
      ${trayRules}

      display: flex;
    }

    /* override link: ring-link's <a class="link"> reads --ring-link-color; an active link inherits the color */
    & ::slotted(:is(ring-link, ring-button[slot='nav'])) {
      --ring-link-color: var(--ring-header-link-color);
    }

    & ::slotted(ring-link[is-active]) {
      color: var(--ring-active-text-color);
    }

    /* Not in Ring UI: the navigation. Its links stand between the logo and the tray, the menu button last */
    & ::slotted(ring-header-tray) {
      order: 1;
    }

    & .menu {
      order: 2;

      /* No padding at the start: the button stands against the tray, with the space of two icons between the icons */
      padding: 0 calc(var(--ring-unit) * 1.5) var(--ring-header-compensate) 0;
    }

    & nav {
      display: contents;
    }

    /* The current link: a bar of 3px in the accent colour, which is no text colour in the light theme */
    & ::slotted([slot='nav'][is-active]) {
      box-shadow: inset 0 -3px var(--ring-border-accent-color);
    }
  }

  .drawer {
    display: flex;
    flex-direction: column;

    padding: calc(var(--ring-unit) * 7) 0 calc(var(--ring-unit) * 2);

    & ::slotted(*) {
      display: block;

      box-sizing: border-box;
      min-height: calc(var(--ring-unit) * 6);
      padding: calc(var(--ring-unit) * 1.5) calc(var(--ring-unit) * 4);

      font-size: var(--ring-font-size-larger);
      line-height: calc(var(--ring-unit) * 3);
    }

    & ::slotted(:is(ring-link, ring-button)) {
      --ring-link-color: var(--ring-header-link-color);
    }

    & ::slotted([is-active]) {
      box-shadow: inset 3px 0 var(--ring-border-accent-color);
    }
  }

  .headerSpaced {
    & ::slotted(:first-child) {
      padding-left: calc(var(--ring-unit) * 4);
    }

    & ::slotted(:last-child) {
      padding-right: calc(var(--ring-unit) * 4);
    }
  }

  /* Not in Ring UI: the tray stands right next to the menu button, which is the last item then */
  .header.headerWithMenu ::slotted(ring-header-tray) {
    padding-right: 0;
  }

  .headerVertical {
    --ring-header: vertical;

    display: inline-flex;
    align-items: center;
    flex-direction: column;

    height: 100%;

    color: var(--ring-text-color);

    background-color: var(--ring-navigation-background-color);

    /* override link */
    & ::slotted(ring-link) {
      --ring-link-color: var(--ring-header-link-color);
    }

    & ::slotted(ring-link[is-active]) {
      color: var(--ring-active-text-color);
    }
  }

  :host-context(html.ring-ui-theme-dark) .headerVertical {
    box-shadow: inset -1px 0 var(--ring-line-color);
  }
`;

// <ring-header-logo>: the .logo div
export const logoStyles = css`
  :host {
    ${logoRules}
  }

  :host([hidden]) {
    display: none;
  }

  ring-icon::part(glyph) {
    width: var(--ring-header-logo-size);
    height: var(--ring-header-logo-size);

    vertical-align: bottom;
  }

  @container style(--ring-header: vertical) {
    :host {
      height: auto;
      padding: calc(var(--ring-unit) * 2) calc(var(--ring-unit) * 1.5);
    }
  }
`;

// <ring-header-links>: the .links scrollable section
export const linksStyles = css`
  ${scrollableSectionStyles}

  :host {
    display: flex;
    align-items: center;
    flex-direction: column;

    min-height: calc(var(--ring-unit) * 5);
  }
`;

// <ring-header-tray>: the .tray div; each child is wrapped in a div
export const trayStyles = css`
  :host {
    ${trayRules}

    display: flex;
  }

  :host([hidden]) {
    display: none;
  }

  @container style(--ring-header: vertical) {
    :host {
      align-items: center;
      flex-direction: column;

      margin-top: auto;
      margin-left: 0;
      padding: 0;
    }
  }

  .trayItemContent {
    height: var(--ring-header-compensated);
  }
`;

// <ring-header-icon>: the .icon classes on the <ring-button>, applied to its <button>
export const iconStyles = css`
  :host {
    display: inline-block;

    vertical-align: top;
  }

  :host([hidden]) {
    display: none;
  }

  ring-button {
    vertical-align: top;
  }

  /* Not in Ring UI */
  :host {
    position: relative;
  }

  .count {
    position: absolute;
    top: calc(var(--ring-unit) * 1.5);
    right: 0;

    box-sizing: border-box;
    min-width: calc(var(--ring-unit) * 2);
    height: calc(var(--ring-unit) * 2);
    padding: 0 calc(var(--ring-unit) / 2);

    pointer-events: none;

    text-align: center;

    color: var(--ring-white-text-color);
    border-radius: var(--ring-unit);
    background-color: var(--ring-main-color);

    font-size: var(--ring-font-size-smaller);
    font-weight: var(--ring-font-weight-bold);
    line-height: calc(var(--ring-unit) * 2);
  }

  @container style(--ring-header: vertical) {
    .count {
      top: 0;
      right: var(--ring-unit);
    }
  }

  .icon::part(button) {
    display: inline-block;
    flex-shrink: 0;

    width: calc(var(--ring-unit) * 5);

    text-align: center;

    vertical-align: top;
  }

  /* override button */
  .icon.icon::part(button) {
    height: var(--ring-header-compensated);

    padding-top: calc(var(--ring-unit) / 2);

    line-height: var(--ring-header-compensated);
  }

  @container style(--ring-header: vertical) {
    .icon.icon::part(button) {
      width: auto;
      height: calc(var(--ring-unit) * 5);

      padding: 0 calc(var(--ring-unit) * 2.75);

      line-height: normal;
    }
  }

  .rotatable::part(icon) {
    transition: transform 0.3s ease-out;
    transform: rotate(0deg);
    transform-origin: 50% 50%;
  }

  .rotated::part(icon) {
    transform: rotate(90deg);
  }
  /* Not in Ring UI: where a finger points a target is at least 44px */
  @media (pointer: coarse) {
    .icon::part(button) {
      width: 44px;
    }
  }
`;

// .profileEmpty, which .profile composes
export const profileEmptyRules = css`
  display: inline-flex;
  align-items: center;

  width: auto;
  height: var(--ring-header-compensated);
  padding-left: var(--ring-unit);

  vertical-align: bottom;
`;

// <ring-profile>: the host is .profileEmpty, or, with the custom state "menu", has no box: the dropdown of the menu
// is .profile (React's dropdown root, which the popup is anchored to)
export const profileStyles = css`
  :host {
    ${profileEmptyRules}
  }

  :host([hidden]) {
    display: none;
  }

  :host(:state(menu)) {
    display: contents;
  }

  ring-dropdown-menu {
    display: contents;
  }

  ring-dropdown-menu::part(dropdown) {
    ${profileEmptyRules}

    height: var(--ring-header-compensated);

    cursor: pointer;
  }

  @container style(--ring-header: vertical) {
    ring-dropdown-menu::part(dropdown) {
      height: auto;
      padding: calc(var(--ring-unit) * 2);
    }
  }

  /* Without a user, React's flex item is the avatar's <span>, inside ring-avatar */
  :host > ring-avatar {
    display: flex;
  }

  .anchorClassName {
    ${resetButton}

    display: flex;
    align-items: center;
    gap: calc(1.5 * var(--ring-unit));
  }

  .avatarWrapper {
    line-height: 0;
  }

  .hasUpdates {
    position: relative;

    &::after {
      position: absolute;
      top: calc(15% - 5px);
      right: calc(15% - 5px);

      display: block;

      width: var(--ring-unit);
      height: var(--ring-unit);

      content: '';

      border: 1px solid var(--ring-white-text-color);
      border-radius: 50%;
      background-color: var(--ring-link-hover-color);
    }
  }

`;
