import {css} from 'lit';

// The :root/:host and dark-theme custom properties of button.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    --ring-button-focus-border-color: var(--ring-border-hover-color);
    --ring-button-shadow: inset 0 0 0 1px;
    --ring-button-loader-width: calc(var(--ring-unit) * 8);
    --ring-button-disabled-text-color: var(--ring-disabled-color);
    --ring-button-loader-components: var(--ring-main-components);
    --ring-button-white-text-disabled-color: var(--ring-white-text-color);
    --ring-button-icon-line-height: calc(var(--ring-unit) * 2);
    --ring-button-border-radius-left: var(--ring-border-radius);
    --ring-button-border-radius-right: var(--ring-border-radius);
  }
`;
