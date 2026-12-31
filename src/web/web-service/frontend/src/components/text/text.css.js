import {css} from 'lit';

export const styles = css`
  :host {
    display: inline;

    color: var(--ring-text-color);
  }

  :host([hidden]) {
    display: none;
  }

  :host([size='s']) {
    font-size: var(--ring-font-size-smaller);
    line-height: var(--ring-line-height-lowest);
  }

  :host([size='m']) {
    font-size: var(--ring-font-size);
    line-height: var(--ring-line-height);
  }

  :host([size='l']) {
    font-size: var(--ring-font-size-larger);
    line-height: var(--ring-line-height-taller);
  }

  :host([is-info]) {
    color: var(--ring-secondary-color);
  }

  :host([is-bold]) {
    font-weight: var(--ring-font-weight-bold);
  }
`;
