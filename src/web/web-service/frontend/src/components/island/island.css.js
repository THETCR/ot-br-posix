import {css} from 'lit';

// island.css, the rules of the island itself (.island). The header and content rules are in header.css.js and
// content.css.js; .narrowIsland and .withoutPaddings reach them through custom properties.
export const styles = css`
  :host {
    --ring-island-gradient-start: rgba(255, 255, 255, 0);
    --ring-island-gradient-stop: var(--ring-content-background-color);
    --ring-island-header-padding: initial;
    --ring-island-scrollable-wrapper-padding: initial;

    display: flex;
    flex-direction: column;

    border: 1px solid var(--ring-line-color);
    border-radius: var(--ring-border-radius-large);

    background-color: var(--ring-content-background-color);
    box-shadow: 0 1px 4px var(--ring-popup-shadow-color);
  }

  :host([hidden]) {
    display: none;
  }

  /* .narrowIsland .header */
  :host([is-narrow]) {
    --ring-island-header-padding: 0 calc(var(--ring-unit) * 2);
  }

  /* .narrowIsland .scrollableWrapper */
  :host([is-narrow]) {
    --ring-island-scrollable-wrapper-padding: calc(var(--ring-unit) * 2);
  }

  /* .withoutPaddings .scrollableWrapper */
  :host(:state(without-paddings)) {
    --ring-island-scrollable-wrapper-padding: 0;
  }
`;
