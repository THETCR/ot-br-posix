import {css} from 'lit';

// input.css. The .outerContainer root is the host: .borderless, .error and the size classes are reflected
// attributes (error="" is an error without description), .empty, .withIcon, .clearable and the height classes are
// states. The clear button is a <ring-button class="clear">: rules for its <button> use ::part.
export const styles = css`
  :host {
    --ring-input-icon-offset: calc(var(--ring-unit) * 2.5);
    --ring-input-padding-inline: var(--ring-unit);
    --ring-input-background-color: var(--ring-content-background-color);

    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  :host(:state(borderless)) {
    /* stylelint-disable-next-line length-zero-no-unit */
    --ring-input-padding-inline: 0px;
  }

  .container {
    position: relative;

    box-sizing: border-box;

    font-size: var(--ring-font-size);
    line-height: var(--ring-line-height);

    & * {
      box-sizing: border-box;
    }
  }

  .input {
    --ring-input-padding-start: var(--ring-input-padding-inline);
    --ring-input-padding-end: var(--ring-input-padding-inline);

    width: 100%;

    margin: 0;
    padding-top: var(--ring-input-padding-block);
    padding-right: var(--ring-input-padding-end);
    padding-bottom: var(--ring-input-padding-block);
    padding-left: var(--ring-input-padding-start);

    transition: border-color var(--ring-ease);

    color: var(--ring-text-color);
    border: 1px solid var(--ring-borders-color);
    border-radius: var(--ring-border-radius);
    outline: none;
    background-color: var(--ring-input-background-color);

    font: inherit;

    caret-color: var(--ring-main-color);

    &:dir(rtl) {
      padding-right: var(--ring-input-padding-start);
      padding-left: var(--ring-input-padding-end);
    }

    &:hover {
      transition: none;

      border-color: var(--ring-border-hover-color);
    }

    :host([error]) & {
      border-color: var(--ring-error-color);
    }

    &:focus {
      transition: none;

      border-color: var(--ring-main-color);
    }

    /* Not in Ring UI: a border of one pixel that changes colour is hard to see */
    &:focus-visible {
      box-shadow: 0 0 0 1px var(--ring-main-color);
    }

    &[disabled] {
      color: var(--ring-disabled-color);
      border-color: var(--ring-border-disabled-color);
      background-color: var(--ring-disabled-background-color);

      -webkit-text-fill-color: var(--ring-disabled-color); /* Required for Safari, see RG-2063 for details */
    }

    /*
      Kill yellow/blue webkit autocomplete
      https://css-tricks.com/snippets/css/change-autocomplete-styles-webkit-browsers/
    */
    &:-webkit-autofill {
      &,
      &:hover,
      &:focus {
        transition: background-color 50000s ease-in-out 0s;
      }
    }
  }

  :host(:state(borderless)) .input {
    border-color: transparent;
    background-color: transparent;
  }

  :host(:state(withIcon)) .input {
    --ring-input-padding-start: calc(var(--ring-input-padding-inline) + var(--ring-input-icon-offset));
  }

  :host(:state(clearable)) .input {
    --ring-input-padding-end: calc(var(--ring-input-padding-inline) + var(--ring-input-icon-offset));
  }

  .icon {
    position: absolute;
    top: calc(var(--ring-input-padding-block) + 1px);
    left: var(--ring-input-padding-inline);

    pointer-events: none;

    color: var(--ring-secondary-color);

    &:dir(rtl) {
      right: var(--ring-unit);
      left: auto;
    }
  }

  .clear {
    position: absolute;
    top: calc(var(--ring-input-padding-block) + 3px);
    right: var(--ring-input-padding-inline);

    :host(:state(empty)) & {
      display: none;
    }

    &:dir(rtl) {
      right: auto;
      left: var(--ring-unit);
    }
  }

  .clear::part(button) {
    /* position: absolute blockifies the button in React; here it positions the host */
    display: block;

    height: auto;

    padding-right: 0;

    /* line-height: inherit loses to .iconOnly.inline of button.css in React, ::part() rules would win */
  }

  textarea.input {
    overflow: hidden;

    box-sizing: border-box;

    resize: none;
  }

  .input::placeholder {
    color: var(--ring-secondary-color);
  }

  .input::-webkit-search-cancel-button {
    -webkit-appearance: none;
  }

  .errorText {
    margin-top: calc(var(--ring-unit) / 2);

    color: var(--ring-error-color);

    font-size: var(--ring-font-size-smaller);
    line-height: var(--ring-line-height-lowest);
  }

  .helpText {
    margin-top: calc(var(--ring-unit) / 2);
  }

  :host([size='S']) {
    width: calc(var(--ring-unit) * 12);
  }

  :host([size='M']) {
    width: calc(var(--ring-unit) * 30);
  }

  :host([size='L']) {
    width: calc(var(--ring-unit) * 50);
  }

  :host([size='FULL']) {
    width: 100%;
  }

  :host(:state(heightS)) {
    --ring-input-padding-block: 1px;
  }

  :host(:state(heightM)) {
    --ring-input-padding-block: 3px;
  }

  :host(:state(heightL)) {
    --ring-input-padding-block: 5px;
  }

  /* Not in Ring UI: a number input with step buttons of touch size (44px) */
  :host(:state(stepper)) .container {
    display: flex;
    gap: calc(var(--ring-unit) / 2);
  }

  :host(:state(stepper)) .input {
    flex: 1;

    min-width: calc(var(--ring-unit) * 6);
    height: 44px;

    text-align: center;
    appearance: textfield;
  }

  :host(:state(stepper)) .input::-webkit-inner-spin-button,
  :host(:state(stepper)) .input::-webkit-outer-spin-button {
    margin: 0;

    appearance: none;
  }

  .step {
    flex: none;
  }

  .step::part(button) {
    width: 44px;
    height: 44px;
    padding: 0;
  }

  /* Not in Ring UI: a field of touch size (44px) where a finger points */
  @media (pointer: coarse) {
    .clear::part(button) {
      min-width: 24px;
      min-height: 24px;
    }

    :host(:state(heightS)),
    :host(:state(heightM)),
    :host(:state(heightL)) {
      --ring-input-padding-block: 11px;
    }
  }
`;
