import {css} from 'lit';

// tags-list has no CSS of its own; the root <div> is the host.
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }
`;
