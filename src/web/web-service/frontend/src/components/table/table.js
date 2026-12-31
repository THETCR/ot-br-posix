import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';

/**
 * @name Table
 */
import chevronDownIcon from '@jetbrains/icons/chevron-down';
import chevronRightIcon from '@jetbrains/icons/chevron-right';
import sortedIcon from '@jetbrains/icons/chevron-12px-down';
import dragIcon from '@jetbrains/icons/drag';
import sortableIcon from '@jetbrains/icons/unsorted-12px';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {live} from 'lit/directives/live.js';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';

import Button from '../button/button';
import Checkbox from '../checkbox/checkbox';
import Icon from '../icon/icon';
import Loader from '../loader/loader';
import Tooltip from '../tooltip/tooltip';
import FocusSensorController from '../global/focus-sensor';
import getUID from '../global/get-uid';
import ShortcutsController from '../shortcuts/shortcuts';
import DisableHoverController from './disable-hover';
import MovableListController, {getItemRoleDescription} from './movable-list';
import Selection from './selection';
import SelectionShortcuts from './selection-shortcuts';
import {styles} from './table.css.js';

function defaultGetItemKey(item) {
  // Default behavior stays backward compatible: use item's "id" if present
  if ('id' in item && (typeof item.id === 'string' || typeof item.id === 'number')) {
    return item.id;
  }
  // If there's no id provided on item and no getKey supplied, fail fast with a clear message
  throw new Error('Table: getItemKey is required when items have no "id" property');
}

function arrayMove(array, from, to) {
  const result = [...array];
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}

/**
 * Interactive table with selection and keyboard navigation support. The table is controlled: it dispatches
 * `select` with the next Selection, and the consumer sets `selection`.
 *
 * The host is the wrapper (`wrapperClassName` is the host's class); `autofocus` focuses it after the first render.
 *
 * @csspart table - The <table> (className in React)
 * @csspart header - The <thead> (headerClassName in React)
 * @csspart loader - The loader over the loading table (loaderClassName in React)
 * @slot empty - Shown in place of the rows of a table without data (renderEmpty in React)
 * @slot loader - Replaces the loader over the loading table (renderLoader in React)
 * @fires select - The selection or the focused row changes; `detail` is the next Selection
 * @fires sort - A sortable column header is clicked; `detail` is `{column, order}`
 * @fires reorder - Draggable rows are reordered; `detail` is `{data, oldIndex, newIndex}`
 * @fires item-click - A row is clicked; `detail` is `{item, event}`
 * @fires item-double-click - A row is double-clicked; `detail` is the item
 * @fires item-collapse - A row's collapse button is clicked; `detail` is the item
 * @fires item-expand - A row's expand button is clicked; `detail` is the item
 */
function noCheckboxTooltip() {
  // No tooltip by default
}

export default class Table extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-checkbox': Checkbox,
    'ring-icon': Icon,
    'ring-loader': Loader,
    'ring-tooltip': Tooltip,
  };

  static properties = {
    data: {type: Array, attribute: false},
    columns: {type: Array, attribute: false},
    selection: {type: Object, attribute: false},
    isSelectable: {type: Boolean, attribute: false},

    /** Extra shortcuts, merged over the selection shortcuts (MultiTable sets them) */
    shortcuts: {type: Object, attribute: false},
    isItemSelectable: {type: Function, attribute: false},
    isLoading: {type: Boolean, attribute: 'is-loading'},
    getItemKey: {type: Function, attribute: false},
    sortKey: {type: String, attribute: 'sort-key', useDefault: true},
    isSortAscending: {type: Boolean, attribute: false},

    /** `draggable` in React: the rows can be reordered by drag and drop */
    areRowsDraggable: {type: Boolean, attribute: 'are-rows-draggable'},
    isDragHandleAlwaysShown: {type: Boolean, attribute: 'is-drag-handle-always-shown'},
    dragHandleTitle: {type: String, attribute: 'drag-handle-title', useDefault: true},
    isHeaderSticky: {type: Boolean, attribute: false},
    stickyHeaderOffset: {type: String, attribute: 'sticky-header-offset', useDefault: true},
    isFirstColumnWide: {type: Boolean, attribute: 'is-first-column-wide'},

    /**
     * Not in Ring UI: below 640 px every row is a block with one value per line, each labelled with the title of
     * its column (a string title only). The header row, and with it the select all checkbox, is not shown there.
     */
    isStacked: {type: Boolean, attribute: 'is-stacked', reflect: true},
    getItemLevel: {type: Function, attribute: false},

    /** getItemClassName in React: a part name of the item's row */
    getItemPart: {type: Function, attribute: false},

    /** getMetaColumnClassName in React: a part name of the item's meta column */
    getMetaColumnPart: {type: Function, attribute: false},
    isItemCollapsible: {type: Function, attribute: false},
    isParentCollapsible: {type: Function, attribute: false},
    isItemCollapsed: {type: Function, attribute: false},
    isSelectionRemote: {type: Boolean, attribute: 'is-selection-remote'},
    isDisabledSelectionVisible: {type: Function, attribute: false},
    getCheckboxTooltip: {type: Function, attribute: false},

    /** cellClassName in React: a part name of every cell */
    cellPart: {type: String, attribute: 'cell-part', useDefault: true},
    caption: {type: String, useDefault: true},
    _isUserSelectEnabled: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    alwaysDisabledHover: {type: Boolean, attribute: false, noAccessor: true},
    rowsFocusable: {type: Boolean, attribute: false, noAccessor: true},
    headerId: {type: String, attribute: false, noAccessor: true},
    shortcutsScope: {type: String, attribute: false, noAccessor: true},
    rowIds: {type: Object, attribute: false, noAccessor: true},
    focusedRows: {type: Object, attribute: false, noAccessor: true},
    skipRowCapture: {type: Object, attribute: false, noAccessor: true},
    prevRowsFocused: {type: Object, attribute: false, noAccessor: true},

    disableHover: {type: Object, attribute: false, noAccessor: true},
    selectionShortcuts: {type: Object, attribute: false, noAccessor: true},
    movable: {type: Object, attribute: false, noAccessor: true},
    focusSensor: {type: Object, attribute: false, noAccessor: true},
    shortcutsController: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  // focus() of the table focuses the element that the focus sensor listens on
  static shadowRootOptions = {...LitElement.shadowRootOptions, delegatesFocus: true};

  getValuesCountCallback() {
    return this.data.length;
  }

  getGhostCallback() {
    return this.renderRoot.querySelector('.draggingTable tr');
  }

  getListCallback() {
    return this.renderRoot.querySelector('table[part=table] > tbody');
  }

  constructor() {
    super();
    this.disableHover = new DisableHoverController(this);
    this.selectionShortcuts = new SelectionShortcuts(this);
    this.movable = new MovableListController(this, {
      getList: this.getListCallback.bind(this),
      getGhost: this.getGhostCallback.bind(this),
      getValuesCount: this.getValuesCountCallback.bind(this),
      onChange: this.handleSortEnd.bind(this),
    });

    /** SimpleTable's table always has the disabledHover class */
    this.alwaysDisabledHover = false;

    /** Whether a row is a stop for Tab */
    this.rowsFocusable = true;
    this.headerId = getUID('table-header-');
    this.shortcutsScope = getUID('ring-table-');
    this.rowIds = new Map();

    /** The focus sensor state of the rows (focusSensorHOC around each Row in React) */
    this.focusedRows = new Set();
    this.skipRowCapture = new Set();
    this.prevRowsFocused = new Map();
    this.data = [];
    this.columns = [];
    this.selection = new Selection();
    this.isSelectable = true;
    this.shortcuts = {};
    this.isItemSelectable = () => true;
    this.isLoading = false;
    this.getItemKey = defaultGetItemKey;
    this.sortKey = 'id';
    this.isSortAscending = true;
    this.areRowsDraggable = false;
    this.isDragHandleAlwaysShown = false;
    this.isHeaderSticky = true;
    this.isFirstColumnWide = false;
    this.isStacked = false;
    this.getItemLevel = () => 0;
    this.getItemPart = () => '';
    this.getMetaColumnPart = () => '';
    this.isItemCollapsible = () => false;
    this.isParentCollapsible = () => false;
    this.isItemCollapsed = () => false;
    this.isSelectionRemote = false;
    this.isDisabledSelectionVisible = () => false;
    this.getCheckboxTooltip = noCheckboxTooltip;
    this._isUserSelectEnabled = true;

    this.focusSensor = new FocusSensorController(this);
    this.shortcutsController = new ShortcutsController(this, {
      map: this.selectionShortcuts.getShortcutsMap(),
      scope: this.shortcutsScope,
      disabled: true,
    });
    this.dragHandleTitle = '';
    this.stickyHeaderOffset = '';
    this.cellPart = '';
    this.caption = '';
  }

  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('mouseup', this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('mouseup', this);
  }

  /** onSelect in React: dispatches `select` with the next selection */
  changeSelection(selection) {
    this.dispatchEvent(new CustomEvent('select', {detail: selection, bubbles: true, composed: true}));
  }

  willUpdate(changed) {
    super.willUpdate(changed);
    this.shortcutsController.setProps({
      map: this.selectionShortcuts.getShortcutsMap(),
      scope: this.shortcutsScope,
      disabled: !this.focusSensor.focused,
    });
  }

  firstUpdated() {
    // focusSensorHOC's autofocus (componentDidMount, after the rows render), with the native autofocus property
    if (this.autofocus) {
      this.focus();
    }
  }

  updated(changed) {
    if (changed.has('data') && changed.get('data') && this.isSelectionRemote) {
      this.changeSelection(this.selection.cloneWith({data: this.data}));
    }

    if (!this.isSelectable && changed.has('isSelectable') && typeof changed.get('isSelectable') === 'boolean') {
      this.changeSelection(this.selection.resetSelection());
    }

    this.updateRowsFocus();
  }

  render() {
    const {data, selection, columns, movable} = this;
    const selectedSize = selection.getSelected().size;

    const headerCells = columns.map((column, index) => html`<th
      class=${classMap({
        headerCell: true,
        headerCellSortable: column.sortable,
        headerCellSorted: this.sortKey === column.id,
        sortedUp: this.isSortAscending && this.sortKey === column.id,
        cellRight: column.rightAlign,
      })}
      part=${ifDefined(column.headerPart)}
      data-column=${index}
      @click=${this.handleHeaderCellClick}
    ><span @click=${this.handleHeaderChildrenClick} role="presentation">${!index && (this.areRowsDraggable || this.isSelectable)
      ? html`<div class="metaColumn headerMetaColumn">${this.isSelectable
        ? html`<ring-checkbox
          aria-labelledby=${this.headerId}
          ?disabled=${!data.length}
          .isChecked=${!!selectedSize && selectedSize === selection.selectAll().getSelected().size}
          @change=${this.handleCheckboxChange}
          @focusin=${this.handleHeaderCheckboxFocus}
        ></ring-checkbox>`
        : nothing}</div>`
      : nothing}</span>${column.getHeaderValue
      ? column.getHeaderValue()
      : column.title}${column.sortable
      ? html`<span class="sorter"><ring-icon .glyph=${this.sortKey === column.id
        ? sortedIcon
        : sortableIcon} class="icon"></ring-icon></span>`
      : nothing}</th>`);

    // The handler of the outer div detects that user holds Shift key
    return html`<div
      role="presentation"
      tabindex="0"
      class="focusSensor"
      @focusin=${this.focusSensor}
      @focusout=${this.focusSensor}
      @mousedown=${this.handleMouseDown}
    ><table part="table" class=${classMap({
      table: true,
      wideFirstColumn: this.isFirstColumnWide,
      userSelectNone: !this._isUserSelectEnabled,
      disabledHover: this.disableHover.disabledHover || this.alwaysDisabledHover,
    })} aria-label=${this.caption || nothing}><thead
      id=${this.headerId}
      part="header"
      style=${styleMap({top: this.stickyHeaderOffset || '0px'})}
      class=${classMap({
        tableHead: true,
        subHeaderSticky: this.isHeaderSticky,
      })}
    >${this.caption
      ? html`<tr><th
        class="headerCell caption"
        colspan=${columns.length + 1}
      >${this.caption}</th></tr>`
      : nothing}<tr>${headerCells}</tr></thead><tbody
      @mousedown=${this.areRowsDraggable
        ? movable
        : nothing}
      @touchstart=${this.areRowsDraggable
        ? movable
        : nothing}
      @focusin=${this.handleRowFocusIn}
      @focusout=${this.handleRowFocusOut}
    >${data.length
      ? repeat(data, this.getItemKey, (value, index) => this.renderRow(value, index, false))
      : html`<tr><td colspan=${columns.length || 1} class="tableMessage"><slot name="empty"></slot></td></tr>`}</tbody></table>${this.areRowsDraggable
      ? html`<div aria-live="assertive" role="log" aria-atomic="true" style=${styleMap({
        position: 'absolute',
        width: '1px',
        height: '1px',
        margin: '-1px',
        border: '0px',
        padding: '0px',
        overflow: 'hidden',
        clip: 'rect(0px, 0px, 0px, 0px)',
        clipPath: 'inset(100%)',
      })}>${movable.liveText}</div>`
      : nothing}${this.areRowsDraggable && data[movable.itemDragged]
      ? html`<table style=${styleMap(movable.getGhostStyle())} class="draggingTable"><tbody>${this.renderRow(data[movable.itemDragged], movable.itemDragged, true)}</tbody></table>`
      : nothing}</div>${this.isLoading
      ? html`<div class="loadingOverlay"><slot name="loader"><ring-loader part="loader"></ring-loader></slot></div>`
      : nothing}`;
  }

  getRowId(item) {
    const key = this.getItemKey(item);
    let id = this.rowIds.get(key);
    if (typeof id !== 'string') {
      id = getUID('table-row-');
      this.rowIds.set(key, id);
    }
    return id;
  }

  // The one template of a row: render() uses it for every row and for the ghost of the dragged row
  renderRow(value, index, isDragged) {
    const id = isDragged
      ? `${this.getRowId(value)}-dragged`
      : this.getRowId(value);
    const selectable = this.isSelectable && this.isItemSelectable(value);
    const selected = this.isSelectable && this.selection.isSelected(value);
    const showFocus = this.selection.isFocused(value);
    const level = this.getItemLevel(value);
    const collapsible = this.isItemCollapsible(value);
    const showDisabledSelection = this.isDisabledSelectionVisible(value);

    const cells = this.columns.map((column, columnIndex) => html`<td
      colspan=${ifDefined(column.colSpan)}
      class=${classMap({cell: true, cellRight: column.rightAlign})}
      part=${[column.part, this.cellPart].filter(Boolean).join(' ') || nothing}
      data-title=${typeof column.title === 'string'
        ? column.title
        : nothing}
    >${!columnIndex && (this.areRowsDraggable || selectable || collapsible || showDisabledSelection || level)
      ? html`<div
        class="metaColumn"
        part=${this.getMetaColumnPart(value) || nothing}
        style=${styleMap({paddingLeft: `${level * 30 + (this.isParentCollapsible(value)
          ? 20
          : 0)}px`})}
      >${this.areRowsDraggable
        ? html`<ring-button data-movable-handle="true" title=${this.dragHandleTitle || 'Drag to reorder'} class=${classMap({
          dragHandle: true,
          visibleDragHandle: this.isDragHandleAlwaysShown,
        })} .icon=${dragIcon}></ring-button>`
        : nothing}${selectable
        ? html`<ring-tooltip .tooltipTitle=${this.getCheckboxTooltip(value)}><ring-checkbox
          aria-labelledby=${id}
          class=${showFocus
            ? 'ring-checkbox_focus'
            : nothing}
          .isChecked=${live(selected)}
          @focusin=${this.handleRowCheckboxFocus}
          @change=${this.handleRowCheckboxChange}
          tabindex="-1"
        ></ring-checkbox></ring-tooltip>`
        : nothing}${!selectable && showDisabledSelection
        ? html`<ring-tooltip .tooltipTitle=${this.getCheckboxTooltip(value)}><ring-checkbox aria-labelledby=${id} .isChecked=${live(selected)} disabled></ring-checkbox></ring-tooltip>`
        : nothing}${collapsible
        ? html`<ring-button class="rowCollapseExpandButton" .icon=${this.isItemCollapsed(value)
          ? chevronRightIcon
          : chevronDownIcon} @click=${this.handleRowCollapseToggle}></ring-button>`
        : nothing}</div>`
      : nothing}${column.getValue
      ? column.getValue(value, column)
      : Reflect.get(value, column.id)}</td>`);

    return html`<tr
      id=${id}
      data-index=${index}
      class=${classMap({
        draggingRow: isDragged,
        row: true,
        rowFocused: showFocus,
        rowSelected: selected,
      })}
      part=${this.getItemPart(value) || nothing}
      tabindex=${this.rowsFocusable
        ? '0'
        : nothing}
      aria-roledescription=${this.areRowsDraggable && !isDragged
        ? getItemRoleDescription(index)
        : nothing}
      style=${styleMap(this.getMovableStyle(index, isDragged) || {})}
      @click=${this.handleRowClick}
      @dblclick=${this.handleRowDoubleClick}
      @keydown=${this.movable}
    >${cells}</tr>`;
  }

  handleRowClick(event) {
    const item = this.getRowItem(event.currentTarget);
    this.dispatchEvent(new CustomEvent('item-click', {detail: {item, event}, bubbles: true, composed: true}));
    if (event.shiftKey) {
      this.toggleRowSelection(item);
    }
  }

  handleRowDoubleClick(event) {
    this.dispatchEvent(new CustomEvent('item-double-click', {detail: this.getRowItem(event.currentTarget), bubbles: true, composed: true}));
  }

  handleRowCheckboxFocus(event) {
    this.restoreRowFocus(this.getRowItem(event.currentTarget));
  }

  handleRowCheckboxChange(event) {
    event.stopPropagation();
    this.toggleRowSelection(this.getRowItem(event.currentTarget));
  }

  handleRowCollapseToggle(event) {
    const item = this.getRowItem(event.currentTarget);
    this.dispatchEvent(new CustomEvent(this.isItemCollapsed(item)
      ? 'item-expand'
      : 'item-collapse', {detail: item, bubbles: true, composed: true}));
  }

  // The children's clicks (the select all checkbox) do not sort
  handleHeaderChildrenClick(event) {
    event.stopPropagation();
  }

  handleHeaderCheckboxFocus(event) {
    event.currentTarget.blur();
  }

  handleHeaderCellClick(event) {
    const column = this.columns[event.currentTarget.dataset.column];
    if (column.sortable) {
      this.dispatchEvent(new CustomEvent('sort', {detail: {column, order: !(this.sortKey === column.id && this.isSortAscending)}, bubbles: true, composed: true}));
    }
  }

  getMovableStyle(index, isDragged) {
    if (!this.areRowsDraggable) {
      return;
    }
    return isDragged
      ? this.movable.getGhostStyle()
      : this.movable.getItemStyle(index);
  }

  getRowElement(item) {
    const index = this.data.indexOf(item);
    const row = this.renderRoot.querySelector('table[part=table] > tbody')?.children[index];
    if (!(row instanceof HTMLElement)) {
      return;
    }
    return row;
  }

  getRowItem(target) {
    if (!(target instanceof Element)) {
      return;
    }
    return this.data[Number(target.closest('tr')?.dataset.index)];
  }

  /** focusSensorHOC's componentDidMount and componentDidUpdate for every row */
  updateRowsFocus() {
    const {selection} = this;
    const tableFocused = this.focusSensor.focused;
    const activeElement = this.shadowRoot?.activeElement;
    const next = new Map();
    for (const item of this.data) {
      const row = this.getRowElement(item);
      const focused = tableFocused && selection.isFocused(item);
      const prevFocused = this.prevRowsFocused.get(item);
      if (row) {
        if (!prevFocused && typeof prevFocused !== 'boolean') {
          // autofocus
          if (selection.isFocused(item)) {
            row.focus();
          }
        } else if (focused && (!row.contains(activeElement) || !prevFocused)) {
          this.restoreRowFocus(item);
        } else if (!focused && prevFocused) {
          row.blur();
        }
      }
      next.set(item, focused);
    }
    this.prevRowsFocused = next;
  }

  restoreRowFocus(item) {
    this.skipRowCapture.add(item);
    this.getRowElement(item)?.focus();
  }

  toggleRowSelection(item) {
    if (this.isSelectable && this.isItemSelectable(item)) {
      this.handleRowSelect(item, !this.selection.isSelected(item));
    }
  }

  handleRowSelect(row, selected) {
    const {selection} = this;
    if (selected) {
      this.changeSelection(selection.select(row));
    } else {
      this.changeSelection(selection.deselect(row));
    }
  }

  handleSortEnd({oldIndex, newIndex}) {
    this.dispatchEvent(new CustomEvent('reorder', {detail: {data: arrayMove(this.data, oldIndex, newIndex), oldIndex, newIndex}, bubbles: true, composed: true}));
  }

  restoreFocusWithoutScroll() {
    const {scrollX, scrollY} = window;
    this.focusSensor.onFocusRestore();
    window.scrollTo(scrollX, scrollY);
  }

  handleMouseDown(event) {
    if (event.shiftKey) {
      this._isUserSelectEnabled = false;
    }
  }

  handleEvent() {
    if (!this._isUserSelectEnabled) {
      this._isUserSelectEnabled = true;
    }
  }

  handleCheckboxChange(event) {
    event.stopPropagation();
    const {selection} = this;

    if (event.detail) {
      this.changeSelection(selection.selectAll());
    } else {
      this.changeSelection(selection.reset());
    }

    this.restoreFocusWithoutScroll();
  }

  handleRowFocusIn(event) {
    const item = this.getRowItem(event.target);
    if (!item) {
      return;
    }
    if (this.skipRowCapture.has(item)) {
      this.skipRowCapture.delete(item);
      return;
    }
    if (!this.focusedRows.has(item)) {
      this.focusedRows.add(item);
      this.changeSelection(this.selection.focus(item));
    }
  }

  handleRowFocusOut(event) {
    const item = this.getRowItem(event.target);
    if (!item || !this.focusedRows.has(item)) {
      return;
    }
    setTimeout(function later(host) {
      if (!host.getRowElement(item)?.contains(host.shadowRoot?.activeElement)) {
        host.focusedRows.delete(item);
      }
    }, 1, this);
  }
}
