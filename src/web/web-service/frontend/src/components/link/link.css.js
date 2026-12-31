import {css} from 'lit';

// The declarations shared by .link and .withLinks a.
export const linkRules = css`
  cursor: pointer;
  transition: color var(--ring-fast-ease);

  color: var(--ring-link-color);
  border-radius: var(--ring-border-radius);

  outline: none;

  /* Links have the text colour: the line tells them apart */
  text-decoration-line: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;

  @media (resolution >= 2dppx) {
    text-decoration-thickness: 0.5px;
  }

  &:hover,
  &.hover {
    text-decoration-line: underline;

    transition: none;

    color: var(--ring-link-hover-color);
  }

  &.pseudo:hover {
    text-decoration: none;
  }

  &:focus-visible {
    box-shadow: 0 0 0 2px var(--ring-border-hover-color);
  }
`;

// link.css rules of the .link classes: shared with components that put the classes on their own elements (list items).
export const linkClasses = css`
  /* React's selector list is .link, .withLinks a: :is() keeps its specificity, so :hover beats .link.active */
  :is(.link, .withLinks a) {
    ${linkRules}
  }

  .link.active {
    color: inherit;
  }

  .inherit:not(:hover) {
    color: inherit;
  }

  .pseudo {
    margin: 0;
    padding: 0;

    text-align: left;

    border: 0;

    background: transparent;

    font: inherit;

    &::-moz-focus-inner {
      padding: 0;

      border: 0;
    }
  }

  /* Not in Ring UI: where a finger points a target is at least 44px */
  @media (pointer: coarse) {
    /* Padding of an inline box moves no text. A list of links gives its lines the height */
    .link {
      margin-inline: -6px;
      padding: calc((46px - 1.2em) / 2) 6px;
    }
  }
`;

// link.css: the link inside <ring-link>.
export const styles = css`
  :host {
    display: inline;
  }

  :host([hidden]) {
    display: none;
  }

  ${linkClasses}
`;

// link.css .withLinks: link styles for the anchors of rendered content (such as Markdown).
export const withLinks = css`
  .withLinks a {
    ${linkRules}
  }
`;
