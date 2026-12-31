import {css} from 'lit';

import {font} from '../global/global.css.js';

// button-group.css, part 1: <ring-button-group>. The host wraps the optional label, the .common div and the optional
// help (a fragment in React; the host is display: contents when there is a label or help). The div tells its slotted children (and, as custom properties inherit, the buttons
// nested in them) the kind of group and their position in it; buttonStyles (part 2) reads these.
// The tokens block is in button-group-tokens.css.js.
export const styles = css`
  :host {
    display: inline-block;
  }

  /* With a label or help, the label, group and help are siblings in the parent's flow, as in React's fragment */
  :host(:state(labelled)) {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  .common {
    position: relative;
    z-index: 0; /* this creates an isolated z-index context */

    display: inline-block;

    white-space: nowrap;
  }

  .buttonGroup {
    --ring-button-group-button-border-color: var(--ring-borders-color);

    border-radius: var(--ring-border-radius);

    box-shadow: var(--ring-button-shadow) var(--ring-button-group-button-border-color);

    line-height: normal;
  }

  .disabled {
    --ring-button-group-button-border-color: var(--ring-border-disabled-color);
  }

  .common ::slotted(*) {
    --ring-button-group-first: 0;
    --ring-button-group-last: 0;
  }

  .common ::slotted(:first-child) {
    --ring-button-group-first: 1;
  }

  .common ::slotted(:last-child) {
    --ring-button-group-last: 1;
  }

  .buttonGroup ::slotted(*) {
    --ring-button-group: group;
  }

  .split ::slotted(*) {
    --ring-button-group: split;
  }

  .common ::slotted(button) {
    border-radius: 0;
  }

  .split ::slotted(button) {
    margin: 0 0 0 -1px;
  }

  .common ::slotted(button:first-child) {
    margin: 0;

    border-top-left-radius: var(--ring-border-radius);
    border-bottom-left-radius: var(--ring-border-radius);
  }

  .common ::slotted(button:last-child) {
    border-top-right-radius: var(--ring-border-radius);
    border-bottom-right-radius: var(--ring-border-radius);
  }

  .help {
    margin-top: calc(var(--ring-unit) * 0.5);
  }
`;

// The .caption rule, for <ring-caption>: the span root is the host.
export const captionStyles = css`
  :host {
    ${font}

    margin-right: var(--ring-unit);

    font-size: var(--ring-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  :host(:empty) {
    margin-right: 0;
  }
`;

// button-group.css, part 2: the rules for the .button inside a <ring-button> in a group, part of <ring-button>'s
// styles. The group is a style container query on the custom properties the group sets (.buttonGroup and .split
// ancestors in React); :host stands for the group ancestor in selectors, keeping their specificity.
export const buttonStyles = css`
  @container style(--ring-button-group: group) {
    :host .button {
      position: relative;

      transition: none;

      box-shadow:
        0 1px var(--ring-button-group-button-border-color) inset,
        0 -1px var(--ring-button-group-button-border-color) inset;
    }

    :host .button[disabled] {
      &::before,
      &::after {
        position: absolute;
        z-index: 0;
        top: 0;
        bottom: 0;

        width: var(--ring-border-radius);

        content: '';

        box-shadow:
          0 1px var(--ring-button-group-button-border-color) inset,
          0 -1px var(--ring-button-group-button-border-color) inset;
      }

      &::before {
        left: calc(var(--ring-border-radius) * -1);
      }

      &::after {
        right: calc(var(--ring-border-radius) * -1);
      }
    }
  }

  @container style(--ring-button-group: group) and style(--ring-button-group-first: 1) {
    :host .button {
      box-shadow:
        0 1px var(--ring-button-group-button-border-color) inset,
        0 -1px var(--ring-button-group-button-border-color) inset,
        1px 0 var(--ring-button-group-button-border-color) inset;

      &::before {
        display: none;
      }
    }
  }

  @container style(--ring-button-group: group) and style(--ring-button-group-last: 1) {
    :host .button {
      box-shadow:
        0 1px var(--ring-button-group-button-border-color) inset,
        0 -1px var(--ring-button-group-button-border-color) inset,
        -1px 0 var(--ring-button-group-button-border-color) inset;

      &::after {
        display: none;
      }
    }
  }

  @container style(--ring-button-group: group) and style(--ring-button-group-first: 1) and style(--ring-button-group-last: 1) {
    :host .button {
      box-shadow:
        0 1px var(--ring-button-group-button-border-color) inset,
        0 -1px var(--ring-button-group-button-border-color) inset,
        -1px 0 var(--ring-button-group-button-border-color) inset,
        1px 0 var(--ring-button-group-button-border-color) inset;

      &::before {
        display: none;
      }
    }
  }

  @container style(--ring-button-group: group) {
    :host .button.button:hover:not(:disabled),
    :host .button.button:active:not(:disabled) {
      --ring-button-border-radius-left: var(--ring-border-radius);
      --ring-button-border-radius-right: var(--ring-border-radius);

      box-shadow: var(--ring-button-shadow) var(--ring-button-border-color);
    }

    :host .button.button:focus-visible {
      --ring-button-border-radius-left: var(--ring-border-radius);
      --ring-button-border-radius-right: var(--ring-border-radius);

      box-shadow:
        var(--ring-button-shadow) var(--ring-border-hover-color),
        0 0 0 1px var(--ring-border-hover-color);
    }

    :host .button.button.active {
      --ring-button-border-radius-left: var(--ring-border-radius);
      --ring-button-border-radius-right: var(--ring-border-radius);

      box-shadow: var(--ring-button-shadow) var(--ring-button-border-color);
    }

    :host .button:focus-visible.active {
      --ring-button-border-radius-left: var(--ring-border-radius);
      --ring-button-border-radius-right: var(--ring-border-radius);

      box-shadow:
        var(--ring-button-shadow) var(--ring-button-border-color),
        0 0 0 1px var(--ring-border-hover-color);
    }

    :host .button.active[disabled] {
      box-shadow: var(--ring-button-shadow) var(--ring-border-hover-color);
    }
  }

  @container style(--ring-button-group: group) or style(--ring-button-group: split) {
    :host .button {
      --ring-button-border-radius-left: 0;
      --ring-button-border-radius-right: 0;
    }
  }

  @container style(--ring-button-group: split) {
    :host .button {
      margin: 0 0 0 -1px;
    }
  }

  @container style(--ring-button-group-first: 1) and (style(--ring-button-group: group) or style(--ring-button-group: split)) {
    :host .button {
      --ring-button-border-radius-left: var(--ring-border-radius);

      margin: 0;
    }
  }

  @container style(--ring-button-group-last: 1) and (style(--ring-button-group: group) or style(--ring-button-group: split)) {
    :host .button {
      --ring-button-border-radius-right: var(--ring-border-radius);
    }
  }

  @container style(--ring-button-group: split) {
    /* .flat is composed by these classes */
    :host(:not(:last-child)) :is(.primaryBlock, .success, .error, .secondary, .ghost) {
      margin-right: 1px;
    }

    :host(:not(:first-child)) :is(.primaryBlock, .success, .error, .secondary, .ghost) {
      margin-left: 1px;
    }
  }

  @container style(--ring-button-group: group) or style(--ring-button-group: split) {
    :host .button {
      position: relative;
      z-index: var(--ring-button-group-default-z-index);

      &[disabled] {
        z-index: var(--ring-button-group-disabled-z-index);
      }

      &:active {
        z-index: var(--ring-button-group-active-z-index);
      }

      &:hover:not(:disabled) {
        z-index: var(--ring-button-group-hover-z-index);
      }

      &:focus {
        z-index: var(--ring-button-group-focus-z-index);
      }
    }

    :host .active {
      z-index: var(--ring-button-group-active-z-index);

      &[disabled] {
        z-index: var(--ring-button-group-default-z-index);
      }
    }
  }
`;
