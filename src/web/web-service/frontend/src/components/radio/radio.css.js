import {css} from 'lit';

// radio.css. The <label class="radio"> root of an item stays in the shadow root.
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  .radio {
    position: relative;

    display: flex;
    flex-direction: row;

    padding: 2px 0;

    text-align: left;

    color: var(--ring-text-color);
    outline: none;

    &:hover .circle {
      transition: none;

      border-color: var(--ring-border-hover-color);
    }
  }

  .circle {
    position: relative;
    top: 2px;

    flex-shrink: 0;

    box-sizing: border-box;
    width: calc(2 * var(--ring-unit));
    height: calc(2 * var(--ring-unit));

    user-select: none;
    transition:
      border-color var(--ring-ease),
      box-shadow var(--ring-ease);
    pointer-events: none;

    border: 1px solid var(--ring-borders-color);
    border-radius: var(--ring-unit);
    background-color: var(--ring-content-background-color);

    &::after {
      position: absolute;
      top: 50%;
      left: 3px;

      width: var(--ring-unit);
      height: var(--ring-unit);

      content: '';

      transition:
        opacity var(--ring-fast-ease),
        transform var(--ring-fast-ease);

      transform: scale(0) translateY(-50%);

      opacity: 0;

      border-radius: calc(var(--ring-unit) / 2);
      background-color: var(--ring-main-color);
    }
  }

  .input {
    position: absolute;
    top: 0;
    left: 0;

    width: 100%;
    height: 100%;
    margin: 0;

    cursor: pointer;

    opacity: 0;

    &[disabled] + .circle {
      border-color: var(--ring-border-disabled-color);
      background-color: var(--ring-disabled-background-color);
    }

    &:checked + .circle {
      border-color: var(--ring-main-color);

      &::after {
        transition: none;

        transform: scale(1) translateY(-50%);

        opacity: 1;
      }
    }

    &:focus + .circle,
    &.focus + .circle {
      border-color: var(--ring-border-hover-color);
      box-shadow: 0 0 0 1px var(--ring-border-hover-color);
    }

    &[disabled] {
      pointer-events: none;
    }

    &[disabled]:checked + .circle {
      border-color: var(--ring-border-hover-color);
      background-color: var(--ring-content-background-color);

      &::after {
        background-color: var(--ring-border-hover-color);
      }
    }

    &[disabled] ~ .label {
      color: var(--ring-disabled-color);
    }
  }

  .label {
    margin-left: var(--ring-unit);

    line-height: var(--ring-line-height);
  }

  /* Not in Ring UI: the tile look. The box is the label; the circle is gone */
  .tile {
    align-items: center;
    justify-content: center;

    box-sizing: border-box;
    min-width: 44px;
    min-height: 44px;
    padding: var(--ring-unit) calc(var(--ring-unit) * 1.5);

    border: 1px solid var(--ring-borders-color);
    border-radius: var(--ring-border-radius);
    background-color: var(--ring-content-background-color);

    & .circle {
      display: none;
    }

    & .label {
      margin-left: 0;
    }

    &:hover {
      border-color: var(--ring-border-hover-color);
    }

    /* The selected box: a thicker line in the main colour; the inset shadow keeps the size */
    &:has(.input:checked) {
      border-color: var(--ring-main-color);
      box-shadow: inset 0 0 0 1px var(--ring-main-color);

      font-weight: var(--ring-font-weight-bold);
    }

    &:has(.input:focus-visible) {
      outline: 2px solid var(--ring-border-hover-color);
      outline-offset: 2px;
    }

    &:has(.input[disabled]) {
      border-style: dashed;
      border-color: var(--ring-border-disabled-color);

      text-decoration: line-through;
    }
  }

  /* Text for assistive technology only */
  .unavailable {
    position: absolute;

    overflow: hidden;

    width: 1px;
    height: 1px;

    clip-path: inset(50%);

    white-space: nowrap;
  }
  /* Not in Ring UI: where a finger points a target is at least 44px */
  @media (pointer: coarse) {
    .radio {
      align-items: center;

      min-height: 44px;
    }
  }
`;

// <ring-radio>: a block holding its items (React renders them in place).
export const groupStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  :host([appearance='tile']) {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ring-unit);
  }

`;
