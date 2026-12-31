import {css} from 'lit';

export const styles = css`
  :host {
    position: relative;

    display: block;

    margin-top: calc(var(--ring-unit) * 2);
    padding: calc(var(--ring-unit) * 2) calc(var(--ring-unit) * 4) calc(var(--ring-unit) * 4);

    border-top: 1px solid var(--ring-popup-border-color);
  }

  :host(:empty),
  :host([hidden]) {
    display: none;
  }

  ::slotted(:is(button, ring-button):not(:last-child)) {
    margin-right: var(--ring-unit);
  }
`;
