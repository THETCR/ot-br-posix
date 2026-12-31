import {css} from 'lit';

// The :root/:host and dark-theme custom properties of tooltip.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-tooltip-background-color: var(--ring-content-background-color);
    --ring-tooltip-text-color: var(--ring-text-color);
  }

  .dark {
    --ring-tooltip-background-color: var(--ring-grey-container-light-color);
    --ring-tooltip-text-color: var(--ring-text-color);
  }
`;
