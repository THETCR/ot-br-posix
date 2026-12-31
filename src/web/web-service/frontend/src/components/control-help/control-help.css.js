import {css} from 'lit';

export const styles = css`
  :host {
    display: block;

    color: var(--ring-secondary-color);

    font-size: var(--ring-font-size-smaller);
    line-height: var(--ring-line-height-lowest);
  }

  :host([hidden]) {
    display: none;
  }
`;
