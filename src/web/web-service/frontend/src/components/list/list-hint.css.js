import {css} from 'lit';

// list.css .item and .hint: the host is the <span class="item hint"> root.
export const styles = css`
  /* .item */
  :host {
    display: block;

    box-sizing: border-box;

    width: calc(100% - 2 * var(--ring-unit));

    text-align: left;
    vertical-align: bottom;
    white-space: nowrap;
    text-decoration: none;

    border-radius: var(--ring-border-radius);

    outline: none;

    font-size: var(--ring-font-size);

    margin-inline: var(--ring-unit);
  }

  /* .item.item */
  :host {
    padding: 3px var(--ring-unit) 5px;

    line-height: calc(var(--ring-unit) * 3);
  }

  /* Override :last-child */
  /* .hint.hint */
  :host {
    width: 100%;

    margin-bottom: 0;

    border-top: 1px solid var(--ring-line-color);
    border-radius: 0;
    background-color: var(--ring-sidebar-background-color);

    font-size: var(--ring-font-size-smaller);
    margin-inline: 0;
    padding-inline: calc(2 * var(--ring-unit));
  }

  :host([hidden]) {
    display: none;
  }
`;
