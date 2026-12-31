import {css} from 'lit';

// The .loader rule of loader-inline.css with its keyframes. `.ring-loader-inline` is the global class for
// markup outside <ring-loader-inline>: include `loaderStyles` in the styles of the shadow root that holds it.
export const loaderStyles = css`
  @keyframes spin {
    0% {
      transform: rotate(0);
    }

    100% {
      transform: rotate(360deg);
    }
  }

  @keyframes pulse {
    0% {
      transform: scale(1);
    }

    100% {
      transform: scale(calc(17 / 12));
    }
  }

  .loader,
  .ring-loader-inline {
    /* needed for better backward-compatibility */

    position: relative;

    display: inline-block;

    overflow: hidden;

    transform: rotate(0);
    animation: spin 1s linear infinite;
    vertical-align: -3px;

    border-radius: var(--ring-unit);

    &,
    &::after {
      transform-origin: 50% 50%;
    }

    &::after {
      display: block;

      width: calc(var(--ring-unit) * 2);
      height: calc(var(--ring-unit) * 2);

      content: '';
      animation: pulse 0.85s cubic-bezier(0.68, 0, 0.74, 0.74) infinite alternate;

      background-image: conic-gradient(var(--ring-loader-inline-stops));
      mask-image: radial-gradient(var(--ring-unit), transparent 71.875%, var(--ring-content-background-color) 71.875%);
    }
  }
`;

// loader-inline.css. The root is a fragment (the loader and the children), so the host is display: inline.
export const styles = css`
  :host {
    display: inline;
  }

  :host([hidden]) {
    display: none;
  }

  .children {
    margin-left: calc(var(--ring-unit) / 2);
  }
`;
