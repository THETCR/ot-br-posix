import {css} from 'lit';

// The :root/:host and dark-theme custom properties of tag.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-error-tag-text-color: var(--ring-main-error-hover-color);
    --ring-tag-max-height: 20px;
  }

  .dark {
    --ring-error-tag-text-color: var(--ring-error-color);
  }
`;
