import {css} from 'lit';

import {ellipsis, extraSmallScreenMedia, fontSmallerLower} from '../global/global.css.js';

// table.css. The .tableWrapper root is the host; the <table class="table"> stays in the shadow root
// (part="table"). Rows, header and cells are rendered by the table, in its shadow root.
export const styles = css`
  :host {
    --ring-table-compensate: 2px;
    --ring-table-compensated: calc(calc(4 * var(--ring-unit)) - var(--ring-table-compensate));
    --ring-table-top: -3px;

    position: relative;

    display: block;
    font-variant-numeric: var(--ring-font-variant-numeric);
  }

  .focusSensor {
    outline: none;
  }

  :host([hidden]) {
    display: none;
  }

  /* repeat() moves the rows that keep their key, where React moves the others: without this,
     Chrome's scroll anchoring follows a moved row and the page jumps on re-sort */
  tbody {
    overflow-anchor: none;
  }

  .table {
    width: 100%;

    border-spacing: 0;
  }

  .userSelectNone {
    user-select: none;
  }

  .headerCell {
    ${fontSmallerLower}

    box-sizing: border-box;
    height: calc(var(--ring-unit) * 3);
    padding-right: calc(var(--ring-unit) * 5);

    text-align: left;
    white-space: nowrap;

    color: var(--ring-secondary-color);

    font-weight: normal;
  }

  .headerCell:first-child {
    padding-left: calc(var(--ring-unit) * 4);
  }

  .headerCell:last-child {
    width: 100%;
    padding-right: calc(var(--ring-unit) * 4);
  }

  .headerCell:first-child:only-child {
    width: initial;
    max-width: none;
  }

  .headerCell.headerCellSorted {
    font-weight: var(--ring-font-weight-bold);
  }

  .headerCell.headerCellSortable {
    cursor: pointer;
  }

  .headerCell .sorter {
    position: absolute;
    top: 5px;

    display: none;

    margin-left: 5px;

    user-select: none;
  }

  .headerCell.headerCellSortable .sorter {
    display: inline-block;
  }

  .sortedUp .icon {
    transform: rotate(180deg);
    transform-origin: center 44%;
  }

  .caption {
    padding-top: var(--ring-unit);
    padding-bottom: 6px;

    color: var(--ring-text-color);
    border-bottom: 0;

    font-size: var(--ring-font-size);
    font-weight: var(--ring-font-weight-bold);
    line-height: var(--ring-line-height-lower);
  }

  .tableHead::after {
    position: absolute;

    width: 100%;

    height: 1px;

    content: '';

    background-color: var(--ring-line-color);
  }

  .subHeaderSticky {
    position: sticky;

    z-index: var(--ring-fixed-z-index);
    top: 0;

    background-color: rgba(var(--ring-content-background-components), 0.9);
  }

  .row {
    outline: none;

    line-height: var(--ring-table-compensated);
  }

  /* stylelint-disable-next-line selector-max-specificity */
  .table:not(.disabledHover) .row:hover {
    background-color: var(--ring-hover-background-color);
  }

  .rowSelected {
    background-color: var(--ring-selected-background-color);
  }

  .rowFocused {
    background-color: var(--ring-hover-background-color);
  }
  /* stylelint-disable-next-line selector-max-specificity */
  .rowFocused .cell:nth-child(1) {
    box-shadow: inset 2px 0 var(--ring-main-color);
  }

  .loadingOverlay {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    background-color: var(--ring-table-loader-background-color);
  }

  .cell {
    ${ellipsis}

    box-sizing: content-box;

    min-width: 0;

    height: calc(4 * var(--ring-unit));
    padding: 0;
    padding-right: calc(var(--ring-unit) * 5);

    color: var(--ring-text-color);
  }

  .cell:first-child {
    padding-left: calc(var(--ring-unit) * 4);
  }

  .cell:last-child {
    width: 100%;

    /* Markup hack, allows cell to have content which is wider than cell and collapses it */

    max-width: 0;
    padding-right: calc(var(--ring-unit) * 4);
  }

  .wideFirstColumn .cell:first-child {
    min-width: calc(var(--ring-unit) * 37);
    max-width: calc(var(--ring-unit) * 77);
  }

  .cell:first-child:only-child {
    width: initial;
    max-width: none;
  }

  .cellUnlimited {
    width: 100%;
  }

  .cellRight {
    text-align: right;
  }

  .metaColumn {
    position: relative;

    float: left;

    height: 16px;
    padding-right: var(--ring-table-compensate);
  }

  .metaColumn.headerMetaColumn {
    padding-top: 1px;
  }

  .dragHandle {
    top: var(--ring-table-top);
    left: calc(-2 * var(--ring-unit));

    cursor: grab;

    opacity: 0;
  }

  /* override button */
  .dragHandle.dragHandle {
    position: absolute;
  }

  .dragHandle::part(button) {
    display: block;

    height: calc(calc(4 * var(--ring-unit)) - var(--ring-table-top));
    padding: 0;
  }

  .dragHandle.visibleDragHandle,
  .row:hover .dragHandle {
    opacity: 1;
  }

  .rowCollapseExpandButton::part(button) {
    padding-right: calc(var(--ring-unit) / 2);
    padding-left: 7px;
  }

  .draggingRow {
    z-index: var(--ring-overlay-z-index);

    background-color: var(--ring-hover-background-color);
  }

  .draggingRow .dragHandle {
    cursor: grabbing;

    opacity: 1;
  }

  .draggingRow .dragHandle::part(icon) {
    color: var(--ring-main-color);
  }

  .draggingTable {
    z-index: var(--ring-overlay-z-index);

    border-spacing: 0;

    /* react-movable portals the ghost to the body, out of the wrapper's numeric font variant */
    font-variant-numeric: normal;
  }

  .tableMessage {
    padding: calc(var(--ring-unit) * 2) calc(var(--ring-unit) * 4);

    color: var(--ring-secondary-color);
  }

  /* Not in Ring UI: stacked rows on a narrow screen */
  @media ${extraSmallScreenMedia} {
    :host([is-stacked]) :is(.table, .tableHead, .tableHead tr, .caption, tbody, .row) {
      display: block;
    }

    :host([is-stacked]) .headerCell:not(.caption) {
      display: none;
    }

    :host([is-stacked]) .caption {
      padding-right: calc(var(--ring-unit) * 2);
      padding-left: calc(var(--ring-unit) * 2);
    }

    :host([is-stacked]) .row {
      padding: var(--ring-unit) 0;

      border-bottom: 1px solid var(--ring-line-color);
    }

    :host([is-stacked]) .cell.cell {
      display: flex;
      justify-content: space-between;
      gap: calc(var(--ring-unit) * 2);

      box-sizing: border-box;
      width: auto;
      min-width: 0;
      max-width: none;
      height: auto;
      min-height: calc(var(--ring-unit) * 3);
      padding: 2px calc(var(--ring-unit) * 2);

      text-align: right;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    :host([is-stacked]) .cell[data-title]::before {
      flex: none;

      max-width: 40%;

      content: attr(data-title);
      text-align: left;

      color: var(--ring-secondary-color);
    }
  }
`;
