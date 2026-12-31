import {css} from 'lit';

// The :root/:host and dark-theme custom properties of header.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-header-link-color: var(--ring-link-color);
  }

  .dark {
    --ring-header-link-color: var(--ring-text-color);
  }
`;
