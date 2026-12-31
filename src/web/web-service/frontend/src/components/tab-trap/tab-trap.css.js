import {css} from 'lit';

export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  .trapButton {
    position: absolute;
    left: -9999px;
  }
`;
