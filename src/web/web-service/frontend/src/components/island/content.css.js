import {css} from 'lit';

// island.css, the rules of the island content (.content).
export const styles = css`
  :host {
    position: relative;

    display: flex;
    overflow: auto;

    width: 100%;
    -webkit-overflow-scrolling: touch;
  }

  :host([hidden]) {
    display: none;
  }

  :host(:state(with-transparent-bottom-border)) {
    transition: border-bottom-color 0.1s;

    border-bottom: 1px solid transparent;
  }

  :host(:state(with-bottom-border):state(with-bottom-border)) {
    border-bottom-color: var(--ring-popup-border-color);
    border-top-left-radius: var(--ring-border-radius);
    border-top-right-radius: var(--ring-border-radius);
  }

  .scrollableWrapper {
    overflow: auto;

    width: 100%;
    padding: var(--ring-island-scrollable-wrapper-padding, calc(var(--ring-unit) * 2) calc(var(--ring-unit) * 4));

    &:focus:not(:focus-visible) {
      outline: none;
    }
  }

  :host(:state(with-top-fade))::before {
    position: absolute;
    z-index: var(--ring-fixed-z-index);
    left: 0;

    display: block;

    width: 100%;
    height: calc(var(--ring-unit) * 3);

    content: '';

    pointer-events: none;

    opacity: 0.8;

    background: linear-gradient(to top, var(--ring-island-gradient-start), var(--ring-island-gradient-stop));
  }

  :host(:state(with-top-fade):first-child)::before {
    border-top-left-radius: var(--ring-border-radius);
    border-top-right-radius: var(--ring-border-radius);
  }

  :host(:state(with-bottom-fade))::after {
    position: absolute;
    bottom: 0;
    left: 0;

    display: block;

    width: 100%;
    height: calc(var(--ring-unit) * 3);

    content: '';
    pointer-events: none;

    opacity: 0.8;
    border-bottom-right-radius: var(--ring-border-radius);
    border-bottom-left-radius: var(--ring-border-radius);
    background: linear-gradient(to bottom, var(--ring-island-gradient-start), var(--ring-island-gradient-stop));
  }
`;
