import {css} from 'lit';

// The :root/:host and dark-theme custom properties of date-picker.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-date-picker-hover-color: var(--ring-border-hover-color);
  }
`;
