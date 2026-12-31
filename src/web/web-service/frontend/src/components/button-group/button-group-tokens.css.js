import {css} from 'lit';

// The :root/:host and dark-theme custom properties of button-group.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-button-group-default-z-index: 1;
    --ring-button-group-disabled-z-index: 0;
    --ring-button-group-active-z-index: 2;
    --ring-button-group-hover-z-index: 3;
    --ring-button-group-focus-z-index: 4;
  }
`;
