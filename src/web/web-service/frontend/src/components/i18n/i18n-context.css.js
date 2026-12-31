import {css} from 'lit';

// The holder only provides the context, like the React provider: it renders no box.
export const styles = css`
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }
`;
