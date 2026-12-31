import {css} from 'lit';

// The :root/:host and dark-theme custom properties of checkbox.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-checkbox-disabled-check-color: var(--ring-white-text-color);
  }

  .dark {
    --ring-checkbox-disabled-check-color: var(--ring-secondary-color);
  }
`;
