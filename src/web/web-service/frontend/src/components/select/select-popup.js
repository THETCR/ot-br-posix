import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import searchIcon from '@jetbrains/icons/search';
import {ContextConsumer} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import hasContent from '../global/has-content';
import {classMap} from 'lit/directives/class-map.js';
import {live} from 'lit/directives/live.js';
import {memoizeOne} from 'memoize-one';

import Caret from '../caret/caret';
import {getStyles, Listeners} from '../global/dom';
import getUID from '../global/get-uid';
import {defaultI18nContext, i18nContext} from '../i18n/i18n-context';
import List, {activeItemContext} from '../list/list';
import Popup, {defaultDirections, popupTargetContext} from '../popup/popup';
import {maxHeightForDirection} from '../popup/position';
import ShortcutsController from '../shortcuts/shortcuts';
import Input from '../input/input';
import {styles} from './select-popup.css.js';
import Button from '../button/button';
import Icon from '../icon/icon';
import LoaderInline from '../loader-inline/loader-inline';
import TagsList from '../tags-list/tags-list';
import Text from '../text/text';

/** The event a selection carries (React creates a `select` Event with the original event) */
export class SelectItemEvent extends Event {
  constructor(originalEvent) {
    super('select', {bubbles: true});
    this.originalEvent = originalEvent;
  }
}

// Select items have keys; the list's items are typed as ListDataItem
function isSelectItem(item) {
  return typeof item.key === 'string' || typeof item.key === 'number';
}

function isArrayOf(value) {
  return Array.isArray(value);
}

// The innermost target of a key event (plain objects from simulated combos have none)
function getTarget(event) {
  return typeof event.composedPath === 'function'
    ? event.composedPath()[0]
    : {};
}

function isEventTargetFilter(event) {
  const target = getTarget(event);
  return target instanceof Element && target.matches('input,textarea');
}

/**
 * Displays a popup with select's options (SelectPopup in React): the filter (with tags), the "select all" bar,
 * the list, the loader or message and the toolbars.
 *
 * Hide it with the native `hidden` attribute.
 *
 * @slot topbar - Content above the filter (topbar in React)
 * @slot toolbar - Content below the list (toolbar in React)
 * @csspart popup - The popup box (className in React)
 * @fires select - When an item is selected (`detail`: `SelectPopupSelectDetail`)
 * @fires close-attempt - On Esc, Tab and outside clicks (`detail`: `{event, isEsc}`)
 * @fires filter - When the filter changes (`detail`: the value)
 * @fires clear - When the filter's clear button is clicked
 * @fires load-more - When the list is scrolled to the bottom
 * @fires select-all - When "Select all" or "Deselect all" is clicked (`detail`: true for select all)
 * @fires empty-popup-enter - On Enter while there is no list
 */
export default class SelectPopup extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-button': Button,
    'ring-icon': Icon,
    'ring-input': Input,
    'ring-list': List,
    'ring-loader-inline': LoaderInline,
    'ring-popup': Popup,
    'ring-tags-list': TagsList,
    'ring-text': Text,
  };

  static properties = {
    data: {type: Array, attribute: false},
    activeIndex: {type: Number, attribute: false},
    isFilterEnabled: {type: Boolean, attribute: false},
    filterOptions: {type: Object, attribute: false},
    filterIcon: {type: String, attribute: false},
    message: {type: String, attribute: false},
    anchorElement: {type: Object, attribute: false},
    maxHeight: {type: Number, attribute: 'max-height', useDefault: true},
    minWidth: {type: Number, attribute: 'min-width', useDefault: true},
    isLoading: {type: Boolean, attribute: 'is-loading'},
    ringPopupTarget: {type: Object, attribute: false},
    isCompact: {type: Boolean, attribute: 'is-compact'},

    /** The dir of the popup content (dir in React; a native attribute of the host) */
    direction: {type: String, useDefault: true},
    directions: {type: Array, attribute: false},
    disabled: {type: Boolean},
    isMoveOverflowEnabled: {type: Boolean, attribute: false},
    isScrollToActiveEnabled: {type: Boolean, attribute: false},
    filterValue: {type: String, attribute: 'filter-value', useDefault: true},
    isInputMode: {type: Boolean, attribute: 'is-input-mode'},
    listId: {type: String, attribute: 'list-id', useDefault: true},
    left: {type: Number, useDefault: true},
    top: {type: Number, useDefault: true},
    offset: {type: Number, useDefault: true},
    isRenderOptimizationEnabled: {type: Boolean, attribute: false},
    isMultiple: {type: Boolean, attribute: false},

    /** The configuration of the multiple mode */
    multipleOptions: {type: Object, attribute: false},
    selected: {type: Array, attribute: false},
    tags: {type: Object, attribute: false},
    isListOverscrollPrevented: {type: Boolean, attribute: 'is-list-overscroll-prevented'},
    _areFilterShortcutsEnabled: {type: Boolean, state: true},
    _tagsActiveIndex: {type: Number, state: true},
    _hasTopbar: {type: Boolean, state: true},
    _hasToolbar: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    isClickingPopup: {type: Boolean, attribute: false, noAccessor: true},
    shortcutsScope: {type: String, attribute: false, noAccessor: true},
    hasUpdatedOnce: {type: Boolean, attribute: false, noAccessor: true},
    enabledFilterShortcuts: {type: Array, attribute: false, noAccessor: true},

    popupTarget: {type: Object, attribute: false, noAccessor: true},
    activeItem: {type: Object, attribute: false, noAccessor: true},
    i18n: {type: Object, attribute: false, noAccessor: true},
    listeners: {type: Object, attribute: false, noAccessor: true},
    shortcutsMap: {type: Object, attribute: false, noAccessor: true},
    popupFilterShortcutsMap: {type: Object, attribute: false, noAccessor: true},
    filterShortcutsController: {type: Object, attribute: false, noAccessor: true},
    adjustListMaxHeight: {type: Function, attribute: false, noAccessor: true},
    shortcutsController: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = styles;

  handleRightKey(event) {
    this.handleNavigation(event);
    return false;
  }

  handleLeftKey(event) {
    this.handleNavigation(event, true);
    return false;
  }

  handleEscKey(event) {
    this.closeAttempt(event, true);
    return false;
  }

  handleEnterKey(event) {
    const {list} = this;
    if (list) {
      return list.enterHandler(event);
    }
    this.dispatch('empty-popup-enter', event);
    return false;
  }

  handleEndKey(event) {
    return !!this.list?.endHandler(event);
  }

  handleHomeKey(event) {
    return !!this.list?.homeHandler(event);
  }

  handleDownKey(event) {
    return !!this.list?.downHandler(event);
  }

  handleUpKey(event) {
    return !!this.list?.upHandler(event);
  }

  constructor() {
    super();
    this.popupTarget = new ContextConsumer(this, {context: popupTargetContext, subscribe: true});
    this.activeItem = new ContextConsumer(this, {context: activeItemContext.valueContext, subscribe: true});
    this.i18n = new ContextConsumer(this, {context: i18nContext, subscribe: true});
    this.listeners = new Listeners();
    this.shortcutsMap = {
      tab: this.tabPress.bind(this),
    };
    this.popupFilterShortcutsMap = {
      up: this.handleUpKey.bind(this),
      down: this.handleDownKey.bind(this),
      home: this.handleHomeKey.bind(this),
      end: this.handleEndKey.bind(this),
      enter: this.handleEnterKey.bind(this),
      esc: this.handleEscKey.bind(this),
      tab: this.tabPress.bind(this),
      backspace: this.handleBackspace.bind(this),
      del: this.removeSelectedTag.bind(this),
      left: this.handleLeftKey.bind(this),
      right: this.handleRightKey.bind(this),
    };
    // FilterWithShortcuts (shortcutsHOC) of React
    this.filterShortcutsController = new ShortcutsController(this, {
      map: this.popupFilterShortcutsMap,
      options: {modal: true},
      disabled: true,
    });
    // Cache the value because this method is called
    // inside `render` function which can be called N times
    // and should be fast as possible.
    // Cache invalidates each time hidden or userDefinedMaxHeight changes
    this.adjustListMaxHeight = memoizeOne((hidden, userDefinedMaxHeight, ringPopupTarget) => {
      if (hidden) {
        return userDefinedMaxHeight;
      }

      // Calculate list's maximum height that can't
      // get beyond the screen
      // @see RG-1838, JT-48358
      const directions = this.directions || defaultDirections;

      // Note:
      // Create a method which'll be called only when the popup opens and before
      // render the list would be a better way
      const anchorNode = this.anchorElement;
      const containerNode = ringPopupTarget instanceof Element
        ? ringPopupTarget
        : document.documentElement;
      return !anchorNode
        ? userDefinedMaxHeight
        : Math.min(
          directions.reduce(
            (maxHeight, direction) => Math.max(
              maxHeight,
              maxHeightForDirection(
                direction,
                anchorNode,
                getStyles(containerNode).position !== 'static' && containerNode,
              ) || 0,
            ),
            100,
          ),
          userDefinedMaxHeight,
        );
    });

    /** True while an item in the popup is being clicked */
    this.isClickingPopup = false;
    this.shortcutsScope = getUID('select-popup-');
    this.shortcutsController = new ShortcutsController(this, {
      map: this.shortcutsMap,
      scope: this.shortcutsScope,
      disabled: true,
    });
    this.hasUpdatedOnce = false;
    this.enabledFilterShortcuts = ['up', 'down', 'home', 'end', 'enter', 'esc', 'tab', 'backspace', 'del', 'left', 'right'];
    this.data = [];
    this.activeIndex = -1;
    this.isFilterEnabled = false;
    this.filterOptions = {};
    this.isMultiple = false;
    this.multipleOptions = {};
    this.message = '';
    this.anchorElement = {};
    this.maxHeight = 600;
    this.minWidth = 240;
    this.isLoading = false;
    this.selected = [];
    this.tags = {};
    this.ringPopupTarget = {};
    this.isCompact = false;
    this.disabled = false;
    this.isMoveOverflowEnabled = true;
    this.isScrollToActiveEnabled = true;
    this.isInputMode = false;
    this.isRenderOptimizationEnabled = true;
    this.isListOverscrollPrevented = false;
    this._areFilterShortcutsEnabled = false;
    this._tagsActiveIndex = -1;
    this._hasTopbar = false;
    this._hasToolbar = false;
    this.filterIcon = '';
    this.direction = '';
    this.directions = defaultDirections;
    this.filterValue = '';
    this.listId = '';
    this.left = 0;
    this.top = 0;
    this.offset = 0;
  }

  connectedCallback() {
    super.connectedCallback();
    this.listeners.add({el: document, event: 'mouseup', handler: this.mouseUpHandler.bind(this)});
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.listeners.removeAll();
  }

  willUpdate() {
    // Not only on slotchange: that one comes after the render, and renders again
    this._hasTopbar = !!this.querySelector(':scope > [slot=topbar]');
    this._hasToolbar = !!this.querySelector(':scope > [slot=toolbar]');
  }

  // `hidden` is the native attribute: Lit does not observe it
  static get observedAttributes() {
    return [...super.observedAttributes, 'hidden'];
  }

  /** The <ring-popup> */
  get popup() {
    return this.renderRoot.querySelector('ring-popup');
  }

  /** The <ring-list> */
  get list() {
    return this.renderRoot.querySelector('ring-list');
  }

  /** The filter <input> (filterRef in React) */
  get filterInput() {
    return this.renderRoot.querySelector('ring-input')?.input;
  }

  attributeChangedCallback(name, old, value) {
    if (name === 'hidden') {
      this.requestUpdate('hidden', typeof old === 'string');
    } else {
      super.attributeChangedCallback(name, old, value);
    }
  }

  async focusFilterWhenShown() {
    await this.popup?.updateComplete;
    if (!this.hidden) {
      this.filterInput?.focus();
    }
  }

  focusFilter() {
    setTimeout(function later(host) {
      host.filterInput?.focus();
    }, 0, this);
  }

  isVisible() {
    return this.popup?.isVisible() || false;
  }

  render() {
    const {multipleOptions: multiple, selected, hidden} = this;
    const {translate} = this.i18n.value || defaultI18nContext;
    const hasTags = hasContent(this.tags);
    const hasFilter = this.isFilterEnabled || hasTags;
    const hasSelectAll = this.isMultiple && (typeof multiple.limit !== 'number' || !multiple.limit) && multiple.selectAll && isArrayOf(selected);
    const hasMessage = typeof this.message === 'string' && !!this.message;
    const activeCount = this.data.filter(item => !item.disabled && (List.isItemType(2, item) || List.isItemType(4, item))).length;
    const selectedDescription = hasSelectAll && multiple.renderSelectedItemsDescription?.(selected, activeCount);
    const filter = hasFilter
      ? html`<div class="filterWrapper">${hasTags
        ? nothing
        : html`<ring-icon .glyph=${this.filterIcon || searchIcon} class="filterIcon"></ring-icon>`}<ring-input
        class=${classMap({filterWithTagsInput: hasTags, filter: true, 'ring-js-shortcuts': true})}
        .value=${live(this.filterValue || '')}
        .placeholder=${typeof this.filterOptions.placeholder === 'string'
          ? this.filterOptions.placeholder
          : translate('filterItems')}
        .ariaOwns=${this.listId}
        .ariaActiveDescendant=${this.activeItem.value}
        autocomplete="off"
        .hasBorder=${false}
        .height=${hasTags
          ? 'S'
          : 'L'}
        ?is-clearable=${!hasTags}
        .enableShortcuts=${this.enabledFilterShortcuts}
        @change=${this.handleFilterChange}
        @click=${this.onClickHandler}
        @clear=${this.handleClear}
        @focusin=${this.onFilterFocus}
        @focusout=${this.popupFilterOnBlur}
      ></ring-input></div>`
      : nothing;

    return html`<ring-popup
      class="popup"
      exportparts="popup"
      .isFocusTrapped=${false}
      ?hidden=${hidden || !(hasFilter || hasSelectAll || this.data.length || this.isLoading || hasMessage || this._hasToolbar || this._hasTopbar)}
      .isAttached=${this.isInputMode}
      .isCloseOnAnchorClickEnabled=${false}
      .anchorElement=${this.anchorElement instanceof Element
        ? this.anchorElement
        : this.getDefaultAnchor()}
      .minWidth=${this.minWidth}
      .directions=${this.directions || defaultDirections}
      .top=${this.top || 0}
      .left=${this.left || 0}
      .offset=${this.offset || 0}
      .target=${this.ringPopupTarget}
      has-large-border-radius
      @mousedown=${this.mouseDownHandler}
    ><div dir=${this.direction || nothing}><slot name="topbar" @slotchange=${this.handleTopbarChange}></slot>${hidden
      // The hidden Popup of React unmounts its content: the List starts from the active index of the select again
      ? nothing
      : html`${hasTags
        ? html`<div class=${classMap({
          filterWithTags: true,
          filterWithTagsFocused: this._areFilterShortcutsEnabled,
        })}>${isArrayOf(selected)
          ? html`<div><ring-tags-list
            .tags=${selected}
            .activeIndex=${this._tagsActiveIndex}
            @tag-remove=${this.handleRemoveTag}
            @tag-click=${this.handleTagClick}
            ?disabled=${this.disabled}
            .customTagComponent=${this.tags.customTagComponent}
          ></ring-tags-list></div>`
          : nothing}${filter}</div>`
        : filter}${hasSelectAll
        ? html`<div class="selectAll">${!activeCount
          ? html`<span></span>`
          : html`<ring-button is-inline @click=${this.handleSelectAll}>${activeCount === selected.length
            ? typeof multiple.deselectAllLabel === 'string'
              ? multiple.deselectAllLabel
              : 'Deselect all'
            : typeof multiple.selectAllLabel === 'string'
              ? multiple.selectAllLabel
              : 'Select all'}</ring-button>`}${selectedDescription || html`<ring-text is-info>${`${selected.length} selected`}</ring-text>`}</div>`
        : nothing}${this.data.length
        ? html`<ring-list
          id=${this.listId || nothing}
          list-role="listbox"
          .maxHeight=${this.getListMaxHeight()}
          .data=${this.data}
          .activeIndex=${this.activeIndex}
          is-active-index-restored
          is-first-item-activated
          @select=${this.handleListSelect}
          @resize=${this.handleListResize}
          @scroll-to-bottom=${this.handleScrollToBottom}
          @change=${this.handleListChange}
          ?hidden=${hidden}
          ?are-shortcuts-enabled=${!hidden}
          .isMoveOverflowEnabled=${this.isMoveOverflowEnabled}
          .isMoveDownOverflowEnabled=${!this.isLoading}
          .isScrollToActiveEnabled=${this.isScrollToActiveEnabled}
          ?is-compact=${this.isCompact}
          ?is-list-overscroll-prevented=${this.isListOverscrollPrevented}
          .isRenderOptimizationEnabled=${this.isRenderOptimizationEnabled}
        ></ring-list>`
        : nothing}${this.isLoading || hasMessage
        ? html`<div class=${classMap({bottomLine: true, bottomLineOverItem: this.data.length > 1})}>${this.isLoading
          ? html`<ring-loader-inline></ring-loader-inline>`
          : nothing}${hasMessage
          ? html`<div class="message">${this.message}</div>`
          : nothing}</div>`
        : nothing}`}<slot name="toolbar" @slotchange=${this.handleToolbarChange}></slot></div></ring-popup>`;
  }

  // The height left for the list in the popup
  getListMaxHeight() {
    return (this.anchorElement instanceof Element
      ? this.adjustListMaxHeight(this.hidden, this.maxHeight, this.ringPopupTarget instanceof Element
        ? this.ringPopupTarget
        : this.popupTarget.value)
      : this.maxHeight) - (this.isFilterEnabled
      ? 35
      : 0) - (this._hasToolbar
      ? 49
      : 0);
  }

  // The checkboxes of the multiple mode items dispatch a composed change, not an event of the select
  handleListChange(event) {
    event.stopPropagation();
  }

  updated(changed) {
    super.updated(changed);
    const hasFilter = this.isFilterEnabled || hasContent(this.tags);
    this.shortcutsController.setProps({
      map: this.shortcutsMap,
      scope: this.shortcutsScope,
      disabled: this.hidden || !this.isFilterEnabled,
    });
    this.filterShortcutsController.setProps({
      map: this.popupFilterShortcutsMap,
      options: {modal: true},
      disabled: !this._areFilterShortcutsEnabled || this.hidden || !hasFilter,
    });
    // autoFocus of the filter: it is rendered each time the popup opens, and on the first render of a shown popup
    if ((changed.has('hidden') || !this.hasUpdatedOnce) && !this.hidden && hasFilter) {
      void this.focusFilterWhenShown();
    }
    this.hasUpdatedOnce = true;
  }

  // The parent of the popup in React: ring-popup would anchor to this host, which has display: contents
  getDefaultAnchor() {
    const root = this.getRootNode();
    return this.parentElement || root.host;
  }

  dispatch(type, detail) {
    this.dispatchEvent(new CustomEvent(type, {bubbles: true, composed: true, detail}));
  }

  closeAttempt(event, isEsc) {
    this.dispatch('close-attempt', {event, isEsc});
  }

  handleNavigation(event, navigateLeft) {
    const {selected} = this;
    const filter = this.filterInput;
    if (
      isEventTargetFilter(event) && filter && Number(new Caret(filter).getPosition()) > 0
      || !isArrayOf(selected)
    ) {
      return;
    }

    let newIndex = -1;
    if (navigateLeft) {
      newIndex = this._tagsActiveIndex < 0
        ? selected.length - 1
        : this._tagsActiveIndex - 1;
    } else if (this._tagsActiveIndex >= 0) {
      newIndex = this._tagsActiveIndex + 1;
    }

    if ((navigateLeft || this._tagsActiveIndex >= 0) && (newIndex >= selected.length || newIndex < 0)) {
      newIndex = -1;
      this.focusFilter();
    }

    this._tagsActiveIndex = newIndex;
  }

  removeTag(tag, event) {
    const {selected} = this;
    if (!isArrayOf(selected)) {
      return;
    }
    const tagToRemove = tag || selected.at(-1);
    if (tagToRemove) {
      this.selectListItem(tagToRemove, event, true);
      this._tagsActiveIndex = -1;
      this.focusFilter();
    }
  }

  removeSelectedTag(event) {
    const {selected, _tagsActiveIndex: tagsActiveIndex} = this;
    if (isArrayOf(selected) && typeof tagsActiveIndex === 'number') {
      this.removeTag(selected[tagsActiveIndex]);
      event.preventDefault?.();
      return false;
    }
    return true;
  }

  handleBackspace(event) {
    if (!hasContent(this.tags)) {
      return true;
    }

    if (!isEventTargetFilter(event)) {
      this.removeSelectedTag(event);
      event.preventDefault?.();
      return false;
    }
    const target = getTarget(event);
    if ((target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) && !target.value) {
      this.removeTag();
      event.preventDefault?.();
      return false;
    }
    return true;
  }

  selectListItem(selected, event, tryKeepOpen = false) {
    this.dispatch('select', {item: selected, event: new SelectItemEvent(event), tryKeepOpen});
  }

  tabPress(event) {
    this.closeAttempt(event, true);
    return false;
  }

  onFilterFocus() {
    this._areFilterShortcutsEnabled = true;
    this._tagsActiveIndex = -1;
  }

  popupFilterOnBlur() {
    if (this._tagsActiveIndex < 0) {
      this._areFilterShortcutsEnabled = false;
    }
  }

  mouseDownHandler() {
    this.isClickingPopup = true;
  }

  handleRemoveTag(event) {
    this.removeTag(event.detail.tag, event.detail.event);
  }

  handleTagClick(event) {
    if (isArrayOf(this.selected)) {
      this._tagsActiveIndex = this.selected.indexOf(event.detail.tag);
    }
  }

  mouseUpHandler() {
    this.isClickingPopup = false;
  }

  onClickHandler() {
    this.filterInput?.focus();
  }

  handleFilterChange(event) {
    // the select gets the popup's own filter event
    event.stopPropagation();
    this.dispatch('filter', event.detail);
  }

  handleClear(event) {
    // the select gets the popup's own clear event
    event.stopPropagation();
    this.dispatch('clear');
  }

  handleListSelect(event) {
    // the select gets the popup's own select event
    event.stopPropagation();
    const {item, event: originalEvent, tryKeepOpen} = event.detail;
    if (isSelectItem(item)) {
      this.selectListItem(item, originalEvent, tryKeepOpen);
    }
  }

  handleListResize() {
    // The popup follows the new size of the list. Not a render of this element: nothing it renders changed.
    this.popup?.redraw();
  }

  handleScrollToBottom(event) {
    event.stopPropagation();
    this.dispatch('load-more');
  }

  handleSelectAll() {
    const {selected} = this;
    if (isArrayOf(selected)) {
      this.dispatch('select-all', this.data.filter(item => !item.disabled && (List.isItemType(2, item) || List.isItemType(4, item))).length !== selected.length);
    }
  }

  handleTopbarChange(event) {
    if (event.target instanceof HTMLSlotElement) {
      this._hasTopbar = !!event.target.assignedNodes({flatten: true}).length;
    }
  }

  handleToolbarChange(event) {
    if (event.target instanceof HTMLSlotElement) {
      this._hasToolbar = !!event.target.assignedNodes({flatten: true}).length;
    }
  }
}
