import {css} from 'lit';

// The :root/:host and dark-theme custom properties of tabs.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-selected-tab-color: var(--ring-text-color);
  }

  .dark {
    --ring-selected-tab-color: var(--ring-text-color);
  }
`;
