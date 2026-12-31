import {css} from 'lit';

// The :root/:host and dark-theme custom properties of input-size.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-input-xs: calc(var(--ring-unit) * 12);
    --ring-input-s: calc(var(--ring-unit) * 12);
    --ring-input-m: calc(var(--ring-unit) * 30);
    --ring-input-l: calc(var(--ring-unit) * 50);
  }
`;
