import {css} from 'lit';

import {ellipsis, font, resetButton} from '../global/global.css.js';

// select.css. In the BUTTON, INPUT and INLINE modes the host is the .select root: its modifier classes are custom
// states (sizeM, heightS, disabled, inputMode, buttonMode…). In the CUSTOM mode the custom anchor is the root and
// the host is display: contents. Inline styles of React (paddingRight of the value) are the
// --ring-select-icons-padding custom property, applied with ::part() by .iconsPadding.
export const styles = css`
  :host {
    position: relative;

    display: inline-block;

    white-space: nowrap;

    color: var(--ring-text-color);
  }

  :host(:state(custom)) {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  .toolbar {
    border-top: 1px solid var(--ring-line-color);
  }

  .button {
    width: 100%;
  }

  .button::part(button) {
    width: 100%;
    padding: 0;

    text-align: left;
  }

  [dir='rtl'] .button::part(button) {
    text-align: right;
    direction: ltr;
  }

  .toolbar .button {
    margin: var(--ring-unit) 0;
  }

  .toolbar .button::part(button) {
    height: calc(4 * var(--ring-unit));
  }

  .button.buttonSpaced::part(button) {
    padding: 0 calc(2 * var(--ring-unit));
  }

  .icons {
    position: absolute;
    top: 0;
    right: 6px;
    bottom: 0;

    padding: calc(var(--ring-unit) * 0.5) 0;

    transition: color var(--ring-ease);

    color: var(--ring-secondary-color);

    line-height: var(--ring-line-height);

    :host(:state(inputMode)) & {
      font-size: var(--ring-font-size);
    }

    :host(:state(heightS)) & {
      line-height: var(--ring-line-height-lowest);
    }

    :host(:state(heightL)) & {
      padding: calc(var(--ring-unit) * 0.75) 0;
    }
  }

  .selectedIcon {
    ${resetButton}

    position: relative;
    top: 3px;

    display: inline-block;

    width: calc(2 * var(--ring-unit));
    height: calc(2 * var(--ring-unit));
    margin: 0 4px;

    background-repeat: no-repeat;
    background-position: center;

    background-size: contain;
  }

  .clearIcon::part(button) {
    margin-top: -1px;
    padding: 0 2px;
  }

  :host(:state(sizeS)) {
    width: calc(var(--ring-unit) * 12);
  }

  :host(:state(sizeM)) {
    width: calc(var(--ring-unit) * 30);
  }

  :host(:state(sizeL)) {
    width: calc(var(--ring-unit) * 50);
  }

  :host(:state(sizeFULL)) {
    width: 100%;
  }

  :host(:state(sizeAUTO)) {
    max-width: 100%;
  }

  :host(:state(buttonMode)) {
    position: relative;

    cursor: pointer;
  }

  .value {
    ${ellipsis}
    ${font}

    display: inline-block;

    box-sizing: border-box;
    width: 100%;
    height: calc(var(--ring-unit) * 4 + 1px);
    padding: 0 0 3px;

    cursor: pointer;
    transition:
      color var(--ring-ease),
      border-color var(--ring-ease);
    text-align: left;
    vertical-align: top;

    color: var(--ring-text-color);

    border: 0;
    border-bottom: 1px solid var(--ring-borders-color);
    outline: none;
    background: transparent;

    &:focus {
      border-color: var(--ring-main-color);
    }

    &.open,
    &:active {
      border-color: transparent;
    }

    &::-moz-focus-inner {
      padding: 0;

      border: 0;
      outline: 0;
    }
  }

  .buttonContainer {
    position: relative;

    font-size: var(--ring-font-size);
  }

  .buttonValue {
    display: block;
  }

  .buttonValue::part(button) {
    ${ellipsis}

    display: block;

    width: 100%;
    padding-left: var(--ring-unit);

    text-align: left;
    vertical-align: calc(var(--ring-unit) * -1);
  }

  .buttonValue::part(button):focus-visible {
    box-shadow: var(--ring-button-shadow) var(--ring-main-color);
  }

  .buttonValueOpen.buttonValueOpen::part(button) {
    box-shadow: var(--ring-button-shadow) var(--ring-main-color);
  }

  .buttonValueEmpty.buttonValueEmpty::part(button) {
    color: var(--ring-secondary-color);
  }

  :host(:state(heightS)) .buttonValue::part(button) {
    font-size: var(--ring-font-size);
  }

  .iconsPadding::part(button),
  .iconsPadding::part(input) {
    padding-right: var(--ring-select-icons-padding);
  }

  .label {
    position: relative;

    color: var(--ring-secondary-color);
  }

  :host(:hover) .value,
  :host(:hover) .icons,
  .buttonValue:focus-within + .icons,
  ring-input:focus-within > .icons,
  .value:focus,
  .value:focus + .icons,
  .open,
  .open + .icons,
  .buttonValueOpen + .icons {
    transition: none;

    color: var(--ring-main-color);
  }

  :host(:state(disabled)) {
    pointer-events: none;

    color: var(--ring-disabled-color);

    & .value {
      color: var(--ring-disabled-color);
      border-bottom-style: dashed;
    }
  }

  /* The popup is portaled out of the select in React: the disabled select does not block it */
  ring-select-popup {
    pointer-events: auto;
  }

  :host(:state(disabled)) .buttonValueEmpty::part(button) {
    color: var(--ring-disabled-color);
    border-bottom-style: dashed;
  }

  .avatar {
    margin: -2px 4px 0 0;

    vertical-align: -5px;
  }

  .popup {
    min-width: calc(var(--ring-unit) * 30);
    max-width: calc(var(--ring-unit) * 40);
  }

  /* input.css .errorText (inputStyles.errorText), a sibling of .select in React: the size of the host is its size */
  .errorText {
    margin-top: calc(var(--ring-unit) / 2);

    white-space: normal;

    color: var(--ring-error-color);

    font-size: var(--ring-font-size-smaller);
    line-height: var(--ring-line-height-lowest);
  }

  /* dropdown.css.js .anchor: the INLINE anchor is a ring-button styled by the dropdown in React */
  .anchor.anchor::part(button) {
    margin-inline: -3px;
    padding-inline: 3px;
  }

  /* Not in Ring UI: where a finger points a target is at least 44px */
  @media (pointer: coarse) {
    .icons {
      right: 0;

      padding: 0;
    }

    .icons ring-button::part(button) {
      min-width: 44px;
      min-height: 44px;
    }
  }
`;
