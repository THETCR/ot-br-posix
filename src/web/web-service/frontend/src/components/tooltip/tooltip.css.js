import {css} from 'lit';

export const styles = css`
  :host([hidden]) {
    display: none;
  }

  /* ThemeProvider's wrapper <span> holds a portal in React: it has no box */
  .themeWrapper,
  .themeWrapper::part(root) {
    display: contents;
  }

  .tooltip::part(popup) {
    max-width: calc(var(--ring-unit) * 50);
    padding: 6px var(--ring-unit);

    text-align: left;

    color: var(--ring-tooltip-text-color);
    border-color: var(--ring-line-color);
    background-color: var(--ring-tooltip-background-color);
    box-shadow: 0 2px 8px var(--ring-popup-shadow-color);
  }

  .long::part(popup) {
    font-size: var(--ring-font-size-smaller);
    line-height: var(--ring-line-height-lowest);
  }
`;
