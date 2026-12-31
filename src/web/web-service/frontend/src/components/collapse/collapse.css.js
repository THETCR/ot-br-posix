import {css} from 'lit';

// collapse.css: the rules of <ring-collapse-content>, whose .container stays in its shadow root.
export const styles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }

  .container {
    position: relative;
    will-change: height, opacity;

    overflow: hidden;
  }

  .transition {
    transition:
      height var(--duration) ease-in-out 0s,
      opacity var(--duration) ease-in-out 0s;
  }

  .summary {
    list-style: none;

    cursor: pointer;
  }

  .trigger {
    cursor: pointer;

    border: 0;
    outline: none;
    background: transparent;
  }

  .fade {
    position: absolute;
    z-index: 10;
    right: 0;
    bottom: 0;
    left: 0;

    height: calc(var(--ring-unit) * 3);

    pointer-events: none;

    color: var(--ring-content-background-color);
    background-image: linear-gradient(to bottom, transparent 0%, currentColor 50%);
  }
`;

// <ring-collapse>: the root <div> is the host.
export const collapseStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }
`;

// <ring-collapse-control>: the root <p> stays in the shadow root.
export const controlStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }
`;
