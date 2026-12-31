import {css} from 'lit';

// The :root/:host and dark-theme custom properties of error-bubble.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-error-bubble-background-color: var(--ring-popup-background-color);
  }

  .dark {
    --ring-error-bubble-background-color: var(--ring-secondary-background-color);
  }
`;
