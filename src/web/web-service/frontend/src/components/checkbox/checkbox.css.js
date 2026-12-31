import {css} from 'lit';

// checkbox.css. The <label class="checkbox"> root stays in the shadow root.
export const styles = css`
  :host {
    display: inline-block;
  }

  :host([hidden]) {
    display: none;
  }

  .checkbox {
    --ring-checkbox-size: 14px;

    position: relative;

    display: inline-flex;
    align-items: baseline;

    text-align: left;

    color: var(--ring-text-color);
    outline: none;

    &:hover .cell {
      transition: background-color var(--ring-ease);

      border-color: var(--ring-border-hover-color);
    }
  }

  .cell {
    position: relative;
    top: -2px;

    display: inline-block;

    box-sizing: border-box;
    width: var(--ring-checkbox-size);
    height: var(--ring-checkbox-size);

    user-select: none;
    transition:
      border-color var(--ring-ease),
      background-color var(--ring-ease),
      box-shadow var(--ring-ease);
    vertical-align: middle;
    pointer-events: none;

    border: 1px solid var(--ring-borders-color);
    border-radius: var(--ring-border-radius-small);
    background-color: var(--ring-content-background-color);
  }

  .icon.icon {
    position: absolute;

    top: 0;
    left: 0;

    opacity: 0;
    color: var(--ring-white-text-color);

    &::part(glyph) {
      position: absolute;
      top: 0;
      left: 0;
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

    &:checked + .cellWrapper .cell,
    &:indeterminate + .cellWrapper .cell {
      border-color: transparent;
      background-color: var(--ring-main-color);
    }

    &:checked + .cellWrapper .check {
      opacity: 1;
    }

    &:focus-visible + .cellWrapper .cell,
    &.focus + .cellWrapper .cell {
      transition: background-color var(--ring-ease);

      border-color: var(--ring-border-hover-color);
      box-shadow: 0 0 0 1px var(--ring-border-hover-color);
    }

    &:indeterminate + .cellWrapper .minus {
      opacity: 1;
    }

    &[disabled] {
      pointer-events: none;
    }

    &[disabled][disabled] + .cellWrapper .cell {
      border-color: var(--ring-border-disabled-color);
      background-color: var(--ring-disabled-background-color);
    }

    &[disabled]:checked + .cellWrapper .cell,
    &[disabled]:indeterminate + .cellWrapper .cell {
      border-color: var(--ring-border-hover-color);
      background-color: var(--ring-border-hover-color);
    }

    &[disabled]:checked + .cellWrapper .check,
    &[disabled]:indeterminate + .cellWrapper .minus {
      color: var(--ring-checkbox-disabled-check-color);
    }

    &:indeterminate:indeterminate + .cellWrapper .check {
      transition: none;

      opacity: 0;
    }

    &[disabled] ~ .label {
      color: var(--ring-disabled-color);
    }
  }

  .label {
    margin-left: var(--ring-unit);

    line-height: normal;
  }

  /* Not in Ring UI: where a finger points a target is at least 44px */
  @media (pointer: coarse) {
    .checkbox {
      align-items: center;

      min-height: 44px;
    }
  }
`;
