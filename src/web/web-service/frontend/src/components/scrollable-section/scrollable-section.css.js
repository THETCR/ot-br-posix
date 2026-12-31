import {css} from 'lit';

export const styles = css`
  :host {
    --ring-scrollable-section-top-shadow: transparent;
    --ring-scrollable-section-right-shadow: transparent;
    --ring-scrollable-section-bottom-shadow: transparent;
    --ring-scrollable-section-left-shadow: transparent;

    display: block;

    box-shadow:
      inset 0 1px 0 var(--ring-scrollable-section-top-shadow),
      inset -1px 0 0 var(--ring-scrollable-section-right-shadow),
      inset 0 -1px 0 var(--ring-scrollable-section-bottom-shadow),
      inset 1px 0 0 var(--ring-scrollable-section-left-shadow);
  }

  :host([hidden]) {
    display: none;
  }

  /* A height or a maximum height of the host limits what scrolls */
  .scroller {
    overflow: auto;

    height: 100%;
    max-height: inherit;
  }

  :host(:not(:state(scrolled-to-top))) {
    --ring-scrollable-section-top-shadow: var(--ring-line-color);
  }

  :host(:not(:state(scrolled-to-right))) {
    --ring-scrollable-section-right-shadow: var(--ring-line-color);
  }

  :host(:not(:state(scrolled-to-bottom))) {
    --ring-scrollable-section-bottom-shadow: var(--ring-line-color);
  }

  :host(:not(:state(scrolled-to-left))) {
    --ring-scrollable-section-left-shadow: var(--ring-line-color);
  }

  /* Not in Ring UI: the horizontal mode. The row scrolls, the host does not */
  :host([is-horizontal]) {
    position: relative;

    display: flex;
    align-items: center;
    gap: var(--ring-unit);

    box-shadow: none;
  }

  .track {
    display: flex;
    overflow-x: auto;
    flex: 1;
    gap: calc(var(--ring-unit) * 2);

    min-width: 0;

    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    overscroll-behavior-x: contain;

    border-radius: var(--ring-border-radius);
    outline: none;
  }

  .track:focus-visible {
    box-shadow: 0 0 0 2px var(--ring-border-hover-color);
  }

  @media (prefers-reduced-motion: no-preference) {
    .track {
      scroll-behavior: smooth;
    }
  }

  .track ::slotted(*) {
    flex: none;

    scroll-snap-align: start;
  }

  /* Touch size */
  .previous,
  .next {
    flex: none;
  }

  .previous::part(button),
  .next::part(button) {
    width: calc(var(--ring-unit) * 5.5);
    height: calc(var(--ring-unit) * 5.5);
    padding: 0;
  }

  /* On a phone the buttons would take a third of the width: touch scrolls there */
  @media (max-width: 639px) {
    .previous,
    .next {
      display: none;
    }
  }
`;
