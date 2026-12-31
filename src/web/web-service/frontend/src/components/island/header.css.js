import {css} from 'lit';

// island.css, the rules of the island header (.header).
export const styles = css`
  :host {
    display: block;
    box-sizing: border-box;
    width: 100%;
    padding: var(--ring-island-header-padding, calc(var(--ring-unit) * 2) calc(var(--ring-unit) * 4) var(--ring-unit));

    transition: border-bottom-color 0.1s;

    border-bottom: 1px solid transparent;

    line-height: 24px;
  }

  :host([hidden]) {
    display: none;
  }

  :host(:state(with-bottom-border):state(with-bottom-border)) {
    border-bottom-color: var(--ring-popup-border-color);
    border-top-left-radius: var(--ring-border-radius);
    border-top-right-radius: var(--ring-border-radius);
  }

  .title {
    display: block;
    float: left;

    margin: 0;

    transform-origin: 0 50%;
    word-break: break-word;

    color: var(--ring-heading-color);

    font-size: inherit;

    font-weight: var(--ring-font-weight-bold);
  }
`;
