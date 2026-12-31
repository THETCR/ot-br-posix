import {css} from 'lit';

// The :root/:host and dark-theme custom properties of progress-bar.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-progress-bar-background-color: rgba(0, 0, 0, 0.2);
    --ring-progress-bar-line-background-color: rgba(255, 255, 255, 0.6);
  }

  .dark {
    --ring-progress-bar-background-color: rgba(255, 255, 255, 0.3);
    --ring-progress-bar-line-background-color: rgba(255, 255, 255, 0.4);
  }
`;
