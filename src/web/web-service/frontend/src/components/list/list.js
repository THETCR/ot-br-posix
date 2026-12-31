import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import {virtualize, virtualizerRef} from '@lit-labs/virtualizer/virtualize.js';
import {html, nothing, LitElement} from 'lit';
import hasContent from '../global/has-content';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {keyed} from 'lit/directives/keyed.js';
import {ref} from 'lit/directives/ref.js';
import {styleMap} from 'lit/directives/style-map.js';

import Avatar from '../avatar/avatar';
import Checkbox from '../checkbox/checkbox';
import createStatefulContext from '../global/create-stateful-context';
import getUID from '../global/get-uid';
import Icon from '../icon/icon';
import scheduleRAF from '../global/schedule-raf';
import getEventKey from '../global/get-event-key';
import memoize from '../global/memoize';
import ShortcutsController from '../shortcuts/shortcuts';
import {ListLayout} from './list-layout';
import {classNameInfo} from './list.classes';
import ListHint from './list-hint';
import {resetButtonClass, styles} from './list.css.js';
import {linkClasses} from '../link/link.css.js';

function isItemType(listItemType, item) {
  return (!!item.rgItemType || typeof item.rgItemType === 'number'
    ? item.rgItemType
    : 2) === listItemType;
}

function isActivatable(item) {
  return hasContent(item) && ![0, 5, 6].includes(item.rgItemType) && !item.disabled;
}

function getDataHash(data) {
  return data.map(it => `${it.key}-${it.disabled}`).join('-');
}

// Events from popups rendered by the template (e.g. a nested Dropdown) come from the top layer: they are inside
// the item's DOM, but not on its surface, so they must not activate the item (portals in React)
function isFromPopup(event) {
  const path = event.composedPath();
  return path.slice(0, path.indexOf(event.currentTarget)).some(node => node instanceof Element && typeof node.popover === 'string');
}

function isSet(value) {
  return (typeof value === 'string' || typeof value === 'number') && !!value;
}

/** The active item id, published for aria-activedescendant (ActiveItemContext in React) */
export const activeItemContext = createStatefulContext('ActiveItem');

/**
 * Displays a list of items.
 *
 * With `isRenderOptimizationEnabled` (the default) only the rows in view are rendered (`@lit-labs/virtualizer`): in a
 * scrollable box with `maxHeight`, otherwise in the window. Without it all rows are rendered.
 *
 * @csspart item-container - The container of each item (itemClassName in React)
 * @csspart label - The label of each item (labelClassName in React)
 * @csspart description - The description of each item (descriptionClassName in React)
 * @csspart details - The details of each item (detailsClassName in React)
 * @fires select - When an item is clicked or selected with Enter (`detail`: `ListSelectDetail`)
 * @fires scroll-to-bottom - When the list is scrolled to the bottom
 * @fires resize - When the size of a list with `isRenderOptimizationEnabled` changes (`detail`: `{width, height}`); does not
 *   bubble
 */
export default class List extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-avatar': Avatar,
    'ring-checkbox': Checkbox,
    'ring-icon': Icon,
    'ring-list-hint': ListHint,
  };

  static properties = {
    data: {type: Array, attribute: false},

    /** Restores the active item by its `key` when `data` changes */
    isActiveIndexRestored: {type: Boolean, attribute: 'is-active-index-restored'},

    /** If there is only one item, activates it */
    isSingleItemActivated: {type: Boolean, attribute: 'is-single-item-activated'},

    /** If there is no active item, activates the first one */
    isFirstItemActivated: {type: Boolean, attribute: 'is-first-item-activated'},
    areShortcutsEnabled: {type: Boolean, attribute: 'are-shortcuts-enabled'},

    /** Shortcuts merged into the list's own ones */
    shortcutsMap: {type: Object, attribute: false},
    isRenderOptimizationEnabled: {type: Boolean, attribute: false},
    isMoveDownOverflowEnabled: {type: Boolean, attribute: false},
    // The aria-label of the host (HTMLElement#ariaLabel), forwarded to the grid
    ariaLabel: {type: String, attribute: 'aria-label', useDefault: true},

    /**
     * Not in Ring UI: `listbox` or `menu` instead of the grid. The rows become options or menu items, and the
     * active one is spoken from a status, because the element with the focus is in another shadow root.
     */
    listRole: {type: String, attribute: 'list-role', useDefault: true},

    /** Text or markup shown below the list */
    hint: {type: Object, attribute: false},

    /** The hint while an item is active */
    hintOnSelection: {type: String, attribute: 'hint-on-selection', useDefault: true},
    maxHeight: {type: Number, attribute: 'max-height', useDefault: true},
    activeIndex: {type: Number, attribute: 'active-index', useDefault: true},

    /** Selects items on mouseup instead of click */
    isMouseUpUsed: {type: Boolean, attribute: 'is-mouse-up-used'},
    isMoveOverflowEnabled: {type: Boolean, attribute: false},
    isCompact: {type: Boolean, attribute: 'is-compact'},
    isScrollToActiveEnabled: {type: Boolean, attribute: false},
    isListOverscrollPrevented: {type: Boolean, attribute: 'is-list-overscroll-prevented'},
    _activeIndex: {type: Number, state: true},
    _isScrolling: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    activeItem: {type: Object, attribute: false, noAccessor: true},
    prevActiveIndex: {type: Number, attribute: false, noAccessor: true},
    prevData: {type: Array, attribute: false, noAccessor: true},
    prevStateActiveIndex: {type: Number, attribute: false, noAccessor: true},
    firstUpdate: {type: Boolean, attribute: false, noAccessor: true},
    uid: {type: String, attribute: false, noAccessor: true},
    hasOverflow: {type: Boolean, attribute: false, noAccessor: true},
    isScrolledToBottom: {type: Boolean, attribute: false, noAccessor: true},
    areRowsRendered: {type: Boolean, attribute: false, noAccessor: true},
    virtualizerHost: {type: Object, attribute: false, noAccessor: true},
    rows: {type: Array, attribute: false, noAccessor: true},
    virtualizerGeneration: {type: Number, attribute: false, noAccessor: true},
    connectedVirtualizerHost: {type: Object, attribute: false, noAccessor: true},

    updateActiveItem: {type: Object, attribute: false, noAccessor: true},
    scheduleScrollListener: {type: Function, attribute: false, noAccessor: true},
    scheduleInitialScroll: {type: Function, attribute: false, noAccessor: true},
    onScrollFrame: {type: Function, attribute: false, noAccessor: true},
    onInitialScrollFrame: {type: Function, attribute: false, noAccessor: true},
    resizeObserver: {type: Object, attribute: false, noAccessor: true},
    itemUID: {type: Function, attribute: false, noAccessor: true},
    ownShortcutsMap: {type: Object, attribute: false, noAccessor: true},
    shortcutsController: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = [resetButtonClass, linkClasses, styles];

  static isItemType = isItemType;

  handleResize(entries) {
    for (const entry of entries) {
      if (this.isRenderOptimizationEnabled) {
        const {width, height} = entry.contentRect;
        // Not bubbling: a bubbling `resize` would reach the resize listeners of window
        this.dispatchEvent(new CustomEvent('resize', {detail: {width, height}, bubbles: false, composed: true}));
      }
    }
  }

  constructor() {
    super();
    this.updateActiveItem = activeItemContext.useUpdate(this);
    this.scheduleScrollListener = scheduleRAF();
    this.scheduleInitialScroll = scheduleRAF();
    this.onScrollFrame = this.checkScrolledToBottom.bind(this);
    this.onInitialScrollFrame = this.scrollToActiveWhenConnected.bind(this);
    this.resizeObserver = new ResizeObserver(this.handleResize.bind(this));
    this.itemUID = memoize(index => getUID(`list-item-${index}-`));
    // Bound once: the map is asked for on every update
    this.ownShortcutsMap = {
      up: this.upHandler.bind(this),
      down: this.downHandler.bind(this),
      home: this.homeHandler.bind(this),
      end: this.endHandler.bind(this),
      enter: this.enterHandler.bind(this),
      'meta+enter': this.enterHandler.bind(this),
      'ctrl+enter': this.enterHandler.bind(this),
      'command+enter': this.enterHandler.bind(this),
      'shift+enter': this.enterHandler.bind(this),
    };
    this.activeItem = {};
    this.prevActiveIndex = -1;
    this.prevData = [];
    this.prevStateActiveIndex = -1;
    this.firstUpdate = true;
    this.uid = getUID('list-');
    // Known only after the render, so not state: a change would render again. They are shown on the elements.
    this.hasOverflow = false;
    this.isScrolledToBottom = false;
    this.areRowsRendered = false;
    this.virtualizerHost = {};
    this.rows = [];
    this.virtualizerGeneration = 0;
    this.connectedVirtualizerHost = {};
    this.data = [];
    this.isActiveIndexRestored = false;
    this.isSingleItemActivated = false;
    this.isFirstItemActivated = false;
    this.areShortcutsEnabled = false;
    this.isRenderOptimizationEnabled = true;
    this.isMoveDownOverflowEnabled = true;
    this.ariaLabel = 'List';
    this.isMouseUpUsed = false;
    this.isMoveOverflowEnabled = true;
    this.isCompact = false;
    this.isScrollToActiveEnabled = true;
    this.isListOverscrollPrevented = false;
    this._activeIndex = -1;
    this._isScrolling = false;
    this.shortcutsController = new ShortcutsController(this, {
      map: this.getShortcutsMap(),
      scope: this.uid,
      disabled: true,
    });
    this.listRole = '';
    this.hintOnSelection = '';
    this.maxHeight = 0;
    this.activeIndex = -1;
    this.shortcutsMap = {};
    this.hint = {};
  }

  connectedCallback() {
    super.connectedCallback();
    this.resizeObserver.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.resizeObserver.disconnect();
  }

  // `hidden` is the native attribute: Lit does not observe it
  static get observedAttributes() {
    return [...super.observedAttributes, 'hidden'];
  }

  /** The scrollable element of the list (`.ring-list__i`) */
  get inner() {
    return this.renderRoot.querySelector('.ring-list__i');
  }

  attributeChangedCallback(name, old, value) {
    if (name === 'hidden') {
      this.requestUpdate('hidden', typeof old === 'string');
    } else {
      super.attributeChangedCallback(name, old, value);
    }
  }

  hasActivatableItems() {
    return this.data.some(isActivatable);
  }

  getFirst() {
    return this.data.find(item => item.rgItemType === 2 || item.rgItemType === 4);
  }

  getSelected() {
    return this.data[this._activeIndex];
  }

  defaultItemHeight() {
    return this.isCompact
      ? 24
      : 32;
  }

  getVisibleListHeight(maxHeight) {
    return maxHeight - this.defaultItemHeight() - 8;
  }

  getId(item) {
    if (!hasContent(item)) {
      return;
    }
    const identificator = typeof item.label === 'string' || item.label
      ? item.label
      : item.description;
    const content = typeof identificator === 'string'
      ? identificator
      : JSON.stringify(identificator);
    return `${this.uid}:${isSet(item.key)
      ? item.key
      : `${item.rgItemType}_${content}`}`;
  }

  /** The list's shortcuts merged with `shortcutsMap` (shortcutsMap in React; Select enables their keys) */
  getShortcutsMap() {
    return !this.shortcutsMap
      ? this.ownShortcutsMap
      : {...this.ownShortcutsMap, ...this.shortcutsMap};
  }

  activateFirst() {
    const firstActivatableIndex = this.data.findIndex(isActivatable);
    if (firstActivatableIndex !== -1) {
      this._activeIndex = firstActivatableIndex;
      this.activeItem = this.data[firstActivatableIndex] || {};
    }
  }

  upHandler(e) {
    const index = this._activeIndex;
    if ((index < 0 || !index) && !this.isMoveOverflowEnabled) {
      return false;
    }

    this.moveHandler(index < 0 || !index
      ? this.data.length - 1
      : index - 1, this.upHandler, e);
    return false;
  }

  downHandler(e) {
    const index = this._activeIndex;
    const isLast = index >= 0 && index + 1 === this.data.length;
    if (isLast && (!this.isMoveOverflowEnabled || !this.isMoveDownOverflowEnabled)) {
      return false;
    }

    this.moveHandler(index < 0 || isLast
      ? 0
      : index + 1, this.downHandler, e);
    return false;
  }

  homeHandler(e) {
    this.moveHandler(0, this.downHandler, e);
    return false;
  }

  endHandler(e) {
    this.moveHandler(this.data.length - 1, this.upHandler, e);
    return false;
  }

  enterHandler(event, shortcut) {
    if (this._activeIndex < 0) {
      return true; // propagate event to the parent component (e.g., QueryAssist)
    }
    const item = this.data[this._activeIndex];
    this.selectIndex(this._activeIndex, event);

    if (typeof item?.href === 'string' && item.href && !event.defaultPrevented) {
      if (shortcut === 'command+enter' || shortcut === 'ctrl+enter') {
        window.open(item.href, '_blank');
      } else if (shortcut === 'shift+enter') {
        window.open(item.href);
      } else {
        window.location.href = item.href;
      }
    }
    event.preventDefault?.();
    return false; // do not propagate event
  }

  scrollToActive() {
    const activeIndex = this._activeIndex;
    if (!this.isScrollToActiveEnabled || activeIndex < 0) {
      return;
    }
    if (this.isRenderOptimizationEnabled) {
      this.scrollToRow(activeIndex + 1);
      return;
    }
    const {inner} = this;
    const itemId = this.getId(this.data[activeIndex]);
    if (typeof itemId === 'string') {
      // scrollIntoView({container: 'nearest'}) is not yet supported in Firefox and Safari, emulating
      const itemElement = this.shadowRoot?.getElementById(itemId);
      if (itemElement && inner) {
        inner.scrollTop = itemElement.offsetTop + itemElement.clientHeight / 2 - inner.clientHeight / 2;
      }
    }
  }

  // getDerivedStateFromProps
  willUpdate(changed) {
    super.willUpdate(changed);
    const {data, activeIndex, isActiveIndexRestored: restoreActiveIndex, prevData, prevActiveIndex, activeItem} = this;
    this.prevActiveIndex = activeIndex;
    this.prevData = data;

    if (data !== prevData) {
      // Only clear activeIndex if it's out of bounds OR the item at that position changed
      const currentActiveIndex = this._activeIndex;
      if (
        currentActiveIndex >= 0
        && (currentActiveIndex >= data.length
          || hasContent(activeItem) && data[currentActiveIndex]?.key !== activeItem.key)
      ) {
        this._activeIndex = -1;
        this.activeItem = {};
      }
      if (this.rows.length !== data.length + 2) {
        if (data.length + 2 < this.rows.length) {
          // The layout caches row sizes by index and keeps those past the new end, which skews the list height:
          // a shorter list gets a new virtualizer. Appended rows (lazy loading) keep it and the scroll position.
          this.virtualizerGeneration++;
        }
        this.rows = Array.from({length: data.length + 2}, (_, index) => index);
      }
    }

    if (activeIndex >= 0 && activeIndex !== prevActiveIndex && activeIndex >= 0 && activeIndex < data.length) {
      this._activeIndex = activeIndex;
      this.activeItem = data[activeIndex] || {};
    } else if (data !== prevData && restoreActiveIndex && isSet(activeItem.key)) {
      // Restore active index if there is an item with the same "key" property
      const index = data.findIndex(item => item.key === activeItem.key);
      if (index !== -1) {
        this._activeIndex = index;
        this.activeItem = data[index] || {};
      }
    }

    // Before the render: activating the first item after it would render again
    const before = changed.get('data');
    if (
      this.activeIndex < 0
      && this.shouldActivateFirstItem()
      && (!this.hasUpdated
        || before && before !== data && getDataHash(data) !== getDataHash(before)
        && !(this._activeIndex >= 0 && before[this._activeIndex]?.key === data[this._activeIndex]?.key))
    ) {
      this.activateFirst();
      // The newly active item is scrolled to, also when its index is the one of before
      this.prevStateActiveIndex = -1;
    }
  }

  render() {
    const hint = this.getSelected() && this.hintOnSelection
      ? this.hintOnSelection
      : this.hint;
    const hasHint = hasContent(hint);
    const maxHeight = !this.maxHeight
      ? 0
      : this.getVisibleListHeight(this.maxHeight);
    const rows = this.isRenderOptimizationEnabled
      ? []
      : this.rows.map(this.renderRow, this);

    return html`${this.listRole
      ? html`<div class="announcer" role="status">${[this.getSelected()?.label, this.getSelected()?.title].find(text => typeof text === 'string') || ''}</div>`
      : nothing}${this.isRenderOptimizationEnabled
      ? html`<div
        aria-label=${ifDefined(this.ariaLabel)}
        aria-readonly="true"
        class=${classMap({'ring-list__i': true, overscrollNone: this.isListOverscrollPrevented})}
        role=${this.listRole || 'grid'}
        tabindex="0"
        style=${styleMap({boxSizing: 'border-box', direction: 'inherit', height: 'auto', position: 'relative', willChange: 'transform', ...!maxHeight
          ? {overflow: 'hidden'}
          : {overflowX: 'hidden', overflowY: 'auto', maxHeight: `${maxHeight}px`}})}
        @scroll=${this.scrollEndHandler}
      >${keyed(this.virtualizerGeneration, html`<div role="none" style="overflow: hidden" ${ref(this.virtualizerRef)} @rangeChanged=${this.handleRowsRendered} @click=${this.handleRowClick}>${virtualize({
        items: this.rows,
        renderItem: this.renderRow.bind(this),
        keyFunction: this.rowKey.bind(this),
        layout: {type: ListLayout, rowHeight: this.estimateRowHeight.bind(this)},
      })}</div>`)}</div>`
      : html`<div class="ring-list__i simpleInner" role="presentation" @scroll=${this.scrollHandler} @mousemove=${this.mouseHandler} @click=${this.handleRowClick}><div aria-label=${ifDefined(this.ariaLabel)} role=${this.listRole || 'grid'} style=${styleMap(!maxHeight
        ? {}
        : {maxHeight: `${maxHeight}px`})}>${rows}</div></div>`}<div class="fade" hidden style=${styleMap(hasHint
      ? {bottom: '32px'}
      : {})}></div>${hasHint
      ? html`<ring-list-hint>${hint}</ring-list-hint>`
      : nothing}`;
  }

  firstUpdated() {
    if (!this.isRenderOptimizationEnabled) {
      this.scrollToActive();
    } else if (this.maxHeight) {
      this.scrollToActive();
    } else {
      // A window-scrolling list measures its viewport after mounting, so an immediate scroll would be
      // overwritten. Scroll on the next frame instead.
      this.scheduleInitialScroll(this.onInitialScrollFrame);
    }
  }

  scrollToActiveWhenConnected() {
    if (this.isConnected) {
      this.scrollToActive();
    }
  }

  updated(changed) {
    super.updated(changed);
    if (this.connectedVirtualizerHost !== this.virtualizerHost) {
      // A virtualizer is created while its (keyed) template is detached, so it finds no scrolling ancestors:
      // connect it again now that it is in the list
      this.connectedVirtualizerHost = this.virtualizerHost;
      const virtualizer = this.virtualizerHost?.[virtualizerRef];
      virtualizer?.disconnected();
      virtualizer?.connected();
    }
    this.shortcutsController.setProps({
      map: this.getShortcutsMap(),
      scope: this.uid,
      disabled: !this.areShortcutsEnabled,
    });
    this.passActiveItem();

    const {_activeIndex: activeIndex, prevStateActiveIndex} = this;
    this.prevStateActiveIndex = activeIndex;
    if (this.firstUpdate) {
      this.firstUpdate = false;
      return;
    }
    if (activeIndex >= 0 && activeIndex !== prevStateActiveIndex) {
      this.scrollToActive();
    }

    this.checkOverflow();
  }

  shouldActivateFirstItem() {
    return this.isFirstItemActivated || this.isSingleItemActivated && this.data.length === 1;
  }

  moveHandler(index, retryCallback, e) {
    if (!this.data.length || !this.hasActivatableItems()) {
      return;
    }
    const correctedIndex = this.data.length < index
      ? 0
      : index;

    const item = this.data[correctedIndex] || {};
    this._activeIndex = correctedIndex;
    this.activeItem = item;
    if (!isActivatable(item)) {
      retryCallback.call(this, e);
      return;
    }

    if (e.key !== 'Home' && e.key !== 'End') {
      e.preventDefault?.();
    }
  }

  // The one template of a row: the virtualizer calls it for the rows in view, render() for every row without it
  renderRow(index) {
    const realIndex = index - 1;
    const item = this.data[realIndex];
    const hover = realIndex >= 0 && realIndex === this._activeIndex;
    const rowStyle = this.isRenderOptimizationEnabled
      ? styleMap({width: '100%'})
      : nothing;

    // top and bottom margins
    if (!item || item.rgItemType === 6) {
      return html`<div role=${this.listRole
        ? 'none'
        : 'row'} aria-selected=${this.listRole
        ? nothing
        : hover} style=${rowStyle}><div role=${this.cellRole()}><div style=${styleMap({height: '8px'})}></div></div></div>`;
    }

    // Hack around SelectNG implementation
    const href = typeof item.url === 'string'
      ? item.url
      : item.href;
    const type = isSet(href)
      ? 1
      : !!item.rgItemType || typeof item.rgItemType === 'number'
        ? item.rgItemType
        : 2;
    if (![0, 1, 2, 4, 5].includes(type)) {
      throw new Error(`Unknown menu element type: ${type}`);
    }
    const className = isSet(item.hoverClassName) && hover
      ? [item.className, item.hoverClassName].filter(isSet).join(' ')
      : item.className;
    const disabled = !!item.disabled;
    const checkable = !!item.checkbox || typeof item.checkbox === 'boolean';
    const hasGeneratedAvatar = item.showGeneratedAvatar && !!item.username;
    const hasLeftNodes = !!item.leftNodes || !!item.glyph || !!item.avatar || hasGeneratedAvatar;
    const showCheckbox = checkable && (item.checkbox || !hasLeftNodes || hover && !disabled);
    const compact = !!item.compact || typeof item.compact === 'boolean'
      ? item.compact
      : this.isCompact;
    const useButton = type !== 1 || !href;
    const classes = classMap({
      link: type === 1,
      pseudo: type === 1 && useButton,
      item: true,
      resetButton: true,
      ...classNameInfo(className),
      action: !disabled,
      actionLink: !disabled && type === 1,
      hover: hover && !disabled,
      compact,
      scrolling: !this.isRenderOptimizationEnabled && this._isScrolling,
      disabled,
    });
    const style = styleMap({
      paddingLeft: `calc(var(--ring-unit) * ${1 + (item.level || 0)}${showCheckbox
        ? ' + var(--ring-list-item-icon-size) + var(--ring-unit)'
        : ''})`,
    });
    const id = this.itemUID(realIndex);
    // The title when it is a string, otherwise the label when that is a string (it can also be an element)
    const label = html`<span class="label" part="label" title=${[item.title, item.label].find(text => typeof text === 'string') || ''}>${item.label}</span>`;
    const description = typeof item.description === 'string'
      ? item.description.trim()
      : item.description;
    const content = html`<div class="top">${showCheckbox
      ? nothing
      : html`<div class="left">${item.leftNodes}${item.glyph
        ? html`<ring-icon class="glyph" .glyph=${item.glyph}></ring-icon>`
        : nothing}${item.avatar || hasGeneratedAvatar
        ? html`<ring-avatar class="avatar" .url=${item.avatar} .size=${20} .subavatar=${item.subavatar} .username=${item.username || ''}></ring-avatar>`
        : nothing}</div>`}${item.labelWrapper
      ? item.labelWrapper(label)
      : label}${description
      ? html`<span class="description" part="description">${description}</span>`
      : nothing}<div class="right">${item.rightGlyph
      ? html`<ring-icon class="rightGlyph" .glyph=${item.rightGlyph}></ring-icon>`
      : nothing}${item.icon
      ? html`<div class="icon" style=${styleMap({backgroundImage: `url("${item.icon}")`})}></div>`
      : nothing}${item.rightNodes}</div></div>${item.details
      ? html`<div class=${classMap({
        details: true,
        padded: !showCheckbox && hasLeftNodes,
      })} part="details">${item.details}</div>`
      : nothing}`;

    return html`<div role=${this.rowRole(type)} aria-selected=${this.rowSelected(type, item, realIndex)} aria-checked=${this.listRole === 'listbox' && typeof item.checkbox === 'boolean'
      ? item.checkbox
      : nothing} aria-disabled=${this.listRole && item.disabled
      ? 'true'
      : nothing} id=${ifDefined(this.getId(item))} data-index=${realIndex} style=${rowStyle}><div role=${this.cellRole()}>${type === 0
      ? html`<span class=${classMap({
        separator: true,
        ...classNameInfo(className),
        separator_first: index === 1,
      })} part=${ifDefined(className)}>${description}</span>`
      : nothing}${type === 5
      ? html`<span class=${classMap({
        title: true,
        ...classNameInfo(className),
        title_first: index === 1,
      })} part=${ifDefined(className)}><span class="label text">${item.label}</span><div class="description">${description}</div></span>`
      : nothing}${type === 4
      ? html`<span role=${typeof item.role === 'string'
        ? item.role
        : 'button'} aria-disabled=${typeof item.disabled === 'boolean'
        ? item.disabled
        : nothing} tabindex="-1" part=${ifDefined(className)} class=${classes} @click=${this.handleCustomClick} @keypress=${this.handleCustomKeyPress} @mouseup=${this.handleCustomMouseUp}>${typeof item.template === 'function'
        ? item.template({item, id, hover, scrolling: this._isScrolling, compact, isFirst: index === 1})
        : item.template}</span>`
      : nothing}${type === 1 || type === 2
      ? html`<div class="itemContainer" part="item-container">${showCheckbox
        ? html`<div class="checkboxContainer"><ring-checkbox aria-labelledby=${id} .isChecked=${item.checkbox} .disabled=${disabled} @change=${this.handleItemCheckboxChange} @click=${this.handleCheckboxClick}></ring-checkbox></div>`
        : nothing}${useButton
        ? html`<button type="button" id=${id} tabindex="-1" part=${ifDefined(className)} class=${classes} style=${style} ?disabled=${disabled} @click=${this.handleItemClick} @mouseup=${this.handleItemMouseUp}>${content}</button>`
        : html`<a id=${id} href=${href} target=${ifDefined(item.target)} rel=${ifDefined(item.rel)} tabindex="-1" part=${ifDefined(className)} class=${classes} style=${style} ?disabled=${disabled} @click=${this.handleItemClick} @mouseup=${this.handleItemMouseUp}>${content}</a>`}</div>`
      : nothing}</div></div>`;
  }

  cellRole() {
    return this.listRole
      ? 'none'
      : 'cell';
  }

  rowRole(type) {
    if (!this.listRole) {
      return 'row';
    }
    if (![2, 1, 4].includes(type)) {
      return 'none';
    }
    return this.listRole === 'menu'
      ? 'menuitem'
      : 'option';
  }

  // The active row is the selected one. An option with a checkbox says checked instead.
  rowSelected(type, item, index) {
    return this.listRole === 'menu' || this.listRole && (![2, 1, 4].includes(type) || typeof item.checkbox === 'boolean')
      ? nothing
      : index === this._activeIndex;
  }

  // A screen reader activates the option itself, not the button in it
  handleRowClick(event) {
    const [target] = event.composedPath();
    const row = target.closest?.('[role=option], [role=menuitem]');
    if (!row || target !== row && target !== row.firstElementChild) {
      return;
    }
    const link = row.querySelector('a[href]');
    if (link) {
      link.click();
    } else {
      this.selectIndex(Number(row.dataset.index), event);
    }
  }

  selectIndex(index, event, tryKeepOpen = false) {
    const item = this.data[index];
    if (!item) {
      return;
    }
    if (!this.isMouseUpUsed && item.onClick) {
      item.onClick(item, event);
    } else if (this.isMouseUpUsed && item.onMouseUp) {
      item.onMouseUp(item, event);
    }

    this.dispatchEvent(new CustomEvent('select', {
      detail: {item, event, tryKeepOpen},
      bubbles: true,
      composed: true,
    }));
  }

  /** Selects the item of the row the event comes from */
  selectRow(event, tryKeepOpen) {
    this.selectIndex(Number(event.currentTarget.closest('[data-index]').dataset.index), event, tryKeepOpen);
  }

  // An item is selected on click, or on mouseup with `useMouseUp`
  handleItemClick(event) {
    if (!this.isMouseUpUsed) {
      this.selectRow(event);
    }
  }

  handleItemMouseUp(event) {
    if (this.isMouseUpUsed) {
      this.selectRow(event);
    }
  }

  // A click on the checkbox is not a click on the item
  handleCheckboxClick(event) {
    event.stopPropagation();
  }

  handleItemCheckboxChange(event) {
    this.selectRow(event, true);
  }

  handleCustomClick(event) {
    if (!isFromPopup(event)) {
      this.handleItemClick(event);
    }
  }

  handleCustomMouseUp(event) {
    if (!isFromPopup(event)) {
      this.handleItemMouseUp(event);
    }
  }

  handleCustomKeyPress(event) {
    // Ignore keys bubbling from interactive content of the template (e.g. a nested input)
    if (event.target !== event.currentTarget) {
      return;
    }

    const key = getEventKey(event);
    if (key === 'Enter' || key === ' ') {
      this.handleItemClick(event);
    }
  }

  /** scrollToRow({index, align: 'center'}) of the virtualized list */
  scrollToRow(index) {
    const virtualizer = this.virtualizerHost?.[virtualizerRef];
    if (!virtualizer) {
      return;
    }
    const {inner} = this;
    const row = this.shadowRoot?.getElementById(this.getId(this.data[index - 1]));
    if (this.maxHeight && inner && row) {
      // A rendered row: center it in the list without scrolling the page
      const rowRect = row.getBoundingClientRect();
      inner.scrollTop += rowRect.top + rowRect.height / 2 - (inner.getBoundingClientRect().top + inner.clientHeight / 2);
      return;
    }
    virtualizer.element(index)?.scrollIntoView({block: 'center'});
  }

  mouseHandler() {
    this._isScrolling = false;
  }

  scrollHandler() {
    this._isScrolling = true;
    this.scrollEndHandler();
  }

  scrollEndHandler() {
    this.scheduleScrollListener(this.onScrollFrame);
  }

  checkScrolledToBottom() {
    const {inner} = this;
    if (inner) {
      const maxScrollingPosition = inner.scrollHeight;
      const currentScrollingPosition = inner.scrollTop + inner.clientHeight + this.defaultItemHeight() / 2;
      const scrolledToBottom = maxScrollingPosition > 0 && currentScrollingPosition >= maxScrollingPosition;
      if (this.isConnected) {
        this.isScrolledToBottom = scrolledToBottom;
        this.showFade();
      }
      if (scrolledToBottom) {
        this.dispatchEvent(new CustomEvent('scroll-to-bottom', {bubbles: true, composed: true}));
      }
    }
  }

  handleRowsRendered() {
    // The virtualizer renders the rows of the new range right after this event: look once they are there
    setTimeout(function showRows(host) {
      host.areRowsRendered = true;
      host.passActiveItem();
      host.checkOverflow();
    }, 0, this);
  }

  /** Tells the element around the list which item is active: the id for its aria-activedescendant. */
  passActiveItem() {
    this.updateActiveItem(
      this.getId(this.activeItem),
      this.hidden
      || !isActivatable(this.activeItem)
      // Before the virtualized list renders rows there is no element for this id yet, and
      // aria-activedescendant would point at a non-existent element.
      || this.isRenderOptimizationEnabled && !this.areRowsRendered,
    );
  }

  checkOverflow() {
    const {inner} = this;
    if (inner) {
      this.hasOverflow = inner.scrollHeight - inner.clientHeight > 1;
      this.showFade();
    }
  }

  /** The fade over the last rows, while there is more to scroll to. */
  showFade() {
    const fade = this.renderRoot.querySelector('.fade');
    if (fade) {
      fade.hidden = !this.hasOverflow || this.isScrolledToBottom;
    }
  }

  virtualizerRef(el) {
    this.virtualizerHost = el instanceof HTMLElement
      ? el
      : {};
  }

  // The height of a row before it is measured, from the known heights of the row types
  estimateRowHeight(index) {
    const item = this.data[index - 1];
    if (!item || item.rgItemType === 6) {
      return 8;
    }
    if (item.rgItemType === 0) {
      return index === 1
        ? 16
        : 25;
    }
    return item.rgItemType === 5
      ? 42
      : 32;
  }

  rowKey(index) {
    const item = this.data[index - 1];
    return !item
      ? `6_${index}`
      : this.getId(item) || String(index);
  }
}
