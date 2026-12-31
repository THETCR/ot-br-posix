import {css} from 'lit';

// The :root/:host and dark-theme custom properties of loader-inline.css, declared on <ring-theme-provider>.
export const tokens = css`
  :host {
    /* stylelint-disable-next-line color-no-hex */
    --ring-loader-inline-stops: #ff00eb, #bd3bff, #008eff, #58ba00, #f48700, #ff00eb;
  }

  .dark {
    /* stylelint-disable-next-line color-no-hex */
    --ring-loader-inline-stops: #ff2eef, #d178ff, #289fff, #88d444, #ffe000, #ff2eef;
  }
`;
