import {ScopedElementsMixin} from '@open-wc/scoped-elements/lit-element.js';
import chevronDownIcon from '@jetbrains/icons/chevron-down';
import closeIcon from '@jetbrains/icons/close-12px';
import {ContextConsumer} from '@lit/context';
import {html, nothing, LitElement} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {live} from 'lit/directives/live.js';
import {styleMap} from 'lit/directives/style-map.js';

import ControlLabel from '../control-label/control-label';
import fuzzyHighlight from '../global/fuzzy-highlight';
import getUID from '../global/get-uid';
import hasContent from '../global/has-content';
import {controlsHeightContext, getGlobalControlsHeight} from '../global/controls-height';
import {defaultI18nContext, i18nContext} from '../i18n/i18n-context';
import Input from '../input/input';
import List, {activeItemContext} from '../list/list';
import {defaultDirections} from '../popup/popup';
import ShortcutsController from '../shortcuts/shortcuts';
import {styles as chevronButtonStyles} from './chevron-button.css.js';
import {styles} from './select.css.js';
import Avatar from '../avatar/avatar';
import Button from '../button/button';
import ListHint from '../list/list-hint';
import SelectPopup from './select-popup';

/**
 * @name Select
 */

function noop() {
  return false;
}

function isInputMode(type) {
  return type === 'INPUT' || type === 'INPUT_WITHOUT_CONTROLS';
}

function isArrayOf(value) {
  return Array.isArray(value);
}

function isSet(value) {
  // An empty object is the default of an object property: not set
  return typeof value === 'object'
    ? Array.isArray(value) || hasContent(value)
    : Boolean(value) || typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean' || typeof value === 'bigint';
}

function getLowerCaseLabel(item) {
  if (
    List.isItemType(0, item)
    || List.isItemType(3, item)
    || typeof item.label !== 'string'
  ) {
    return;
  }

  return item.label.toLowerCase();
}

function getFilterFn(isFilterEnabled, filter) {
  const preserveSeparators = !isFilterEnabled || filter.preserveSeparators;

  if (isSet(filter.fn)) {
    return {check: filter.fn, preserveSeparators};
  }

  if (filter.fuzzy) {
    return {
      check(itemToCheck, checkString) {
        const lowerCaseLabel = getLowerCaseLabel(itemToCheck);
        return typeof lowerCaseLabel !== 'string' || fuzzyHighlight(checkString, lowerCaseLabel).matched;
      },
      preserveSeparators,
    };
  }

  return {
    check(itemToCheck, checkString) {
      const lowerCaseLabel = getLowerCaseLabel(itemToCheck);
      return typeof lowerCaseLabel !== 'string' || lowerCaseLabel.includes(checkString);
    },
    preserveSeparators,
  };
}

function buildMultipleMap(selected) {
  return Object.fromEntries(selected.map(item => [item.key, true]));
}

function getAddButton(isAddEnabled, add, filterString, exactMatch) {
  if (!isAddEnabled || !(filterString && !exactMatch || add.alwaysVisible)) {
    return {};
  }
  const regexpFails = isSet(add.regexp) && !add.regexp.test(filterString);
  const tooShort = isSet(add.minlength) && !!add.minlength && filterString.length < add.minlength;
  if (regexpFails || tooShort) {
    if (!add.alwaysVisible) {
      return {};
    }
  }

  let label = filterString;
  if (isSet(add.label) && add.label) {
    label = typeof add.label === 'function'
      ? add.label(filterString)
      : add.label;
  }

  return {
    prefix: add.prefix,
    label,
    delayed: !!add.delayed || typeof add.delayed === 'boolean'
      ? add.delayed
      : true,
  };
}

function getItemLabel({selectedLabel, label}) {
  if (typeof selectedLabel === 'string') {
    return selectedLabel;
  }
  return typeof label === 'string'
    ? label
    : '';
}

function getListItems(props, state, rawFilterString) {
  const {data, multiple, multipleConfig} = props;
  let filterString = rawFilterString.trim();

  if (
    isInputMode(props.type)
    && !props.allowAny
    && isSet(state.selected)
    && !isArrayOf(state.selected)
    && filterString === state.selected.label
  ) {
    filterString = ''; // ignore multiple if it is exactly the selected item
  }
  const lowerCaseString = filterString.toLowerCase();

  const filteredData = [];
  let exactMatch = false;

  const {check, preserveSeparators} = getFilterFn(props.isFilterEnabled, props.filterOptions);

  for (const dataItem of data) {
    let item = {...dataItem};
    if (check(item, lowerCaseString, data)) {
      const lastItem = filteredData.at(-1);
      if (
        !preserveSeparators
        && List.isItemType(0, item)
        && (!lastItem || List.isItemType(0, lastItem))
      ) {
        continue;
      }

      exactMatch = item.label === filterString;

      if (multiple && !multipleConfig?.removeSelectedItems) {
        item = {...item, checkbox: !!state.multipleMap?.[item.key]};
      }

      const {selected} = state;
      if (isSet(multipleConfig?.limit) && multipleConfig.limit && isArrayOf(selected)) {
        item = {
          ...item,
          disabled: multipleConfig.limit === selected.length && !selected.some(selectedItem => selectedItem.key === item.key),
        };
      }

      // Ignore item if it's multiple and is already selected
      if (!(multipleConfig?.removeSelectedItems && state.multipleMap?.[item.key])) {
        filteredData.push(item);
      }
    }
  }

  const lastItem = filteredData.at(-1);
  if (!preserveSeparators && lastItem && List.isItemType(0, lastItem)) {
    filteredData.pop();
  }

  return {filteredData, addButton: getAddButton(props.isAddEnabled, props.add, filterString, exactMatch)};
}

function getValueForFilter(selected, type, filterValue) {
  return isSet(selected) && !isArrayOf(selected) && isInputMode(type)
    ? getItemLabel(selected)
    : filterValue;
}

function noInitial() {
  return '';
}

/**
 * Displays a select.
 *
 * In the BUTTON, INPUT and INLINE modes (`type`) the host is the select's root: `class` goes on it.
 * In the CUSTOM mode `customAnchor` renders the anchor.
 *
 * @csspart popup - The popup box (popupClassName in React)
 * @csspart button - The <button> of the BUTTON and INLINE modes (buttonClassName in React)
 * @slot top-toolbar - Content above the list in the popup (renderTopToolbar in React)
 * @slot bottom-toolbar - Content below the list in the popup (renderBottomToolbar in React)
 * @csspart toolbar - The bottom toolbar of the popup (toolbarClassName in React)
 * @csspart outer-container - The <ring-input> of the INPUT modes
 * @csspart input - The <input> of the INPUT modes
 * @csspart container - The container of the <input> in the INPUT modes
 * @fires before-open - Before the popup opens (onBeforeOpen in React)
 * @fires open - When the popup has opened
 * @fires close - When the popup has closed (`detail`: the selection)
 * @fires load-more - When the list is scrolled to the bottom
 * @fires filter - When the filter changes (`detail`: the value)
 * @fires select - When an item is selected (`detail`: `SelectChangeDetail`)
 * @fires deselect - When an item is deselected in the multiple mode (`detail`: the item)
 * @fires change - When the selection changes (`detail`: `SelectChangeDetail`)
 * @fires add - When the "Add" button is clicked (`detail`: the filter value)
 * @fires done - On Enter
 * @fires reset - On Esc with `getInitial`
 * @fires outside-click - On a click outside the popup (`detail`: the click event)
 */
export default class Select extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'ring-avatar': Avatar,
    'ring-button': Button,
    'ring-control-label': ControlLabel,
    'ring-input': Input,
    'ring-list-hint': ListHint,
    'ring-select-popup': SelectPopup,
  };

  static properties = {
    data: {type: Array, attribute: false},

    /** Enables the filter (not in the INPUT modes) */
    isFilterEnabled: {type: Boolean, attribute: false},

    /** The configuration of the filter: `fn`, `fuzzy`, `value`, `placeholder`, `preserveSeparators` */
    filterOptions: {type: Object, attribute: false},
    filterIcon: {type: String, attribute: false},

    /** Shows the button that clears the selection (clear in React) */
    isClearable: {type: Boolean, attribute: 'is-clearable'},

    /** Shows a loading indicator while data is loading */
    isLoading: {type: Boolean, attribute: 'is-loading'},
    disabled: {type: Boolean},
    loadingMessage: {type: String, attribute: 'loading-message', useDefault: true},
    notFoundMessage: {type: String, attribute: 'not-found-message', useDefault: true},
    type: {type: String, useDefault: true},
    size: {type: String, useDefault: true},

    /** INPUT mode: clears the input after an option is selected */
    isSelectedShown: {type: Boolean, attribute: false},

    /** INPUT mode: allows any value to be entered */
    isAnyAllowed: {type: Boolean, attribute: 'is-any-allowed'},

    /** Height of the options list, including the filter and the "Add" button */
    maxHeight: {type: Number, attribute: 'max-height', useDefault: true},
    isArrowShown: {type: Boolean, attribute: false},

    /** Whether the popup is open initially */
    isPopupShown: {type: Boolean, attribute: 'is-popup-shown'},
    directions: {type: Array, attribute: false},

    /** BUTTON or INPUT label (nothing selected) */
    label: {type: String, useDefault: true},

    /** BUTTON or INPUT label (something selected) */
    selectedLabel: {type: String, attribute: 'selected-label', useDefault: true},
    labelType: {type: String, attribute: 'label-type', useDefault: true},

    /** Placeholder for the INPUT modes */
    inputPlaceholder: {type: String, attribute: 'input-placeholder', useDefault: true},
    height: {type: String, useDefault: true},

    /** Element to bind the popup to (the select by default) */
    targetElement: {type: Object, attribute: false},

    /** Forwarded to the combobox (aria-labelledby in React) */
    ariaLabelledBy: {type: String, attribute: false},
    getInitial: {type: Function, attribute: false},
    minWidth: {type: Number, attribute: 'min-width', useDefault: true},
    top: {type: Number, useDefault: true},
    left: {type: Number, useDefault: true},
    offset: {type: Number, useDefault: true},
    isRenderOptimizationEnabled: {type: Boolean, attribute: false},
    ringPopupTarget: {type: Object, attribute: false},
    isListOverscrollPrevented: {type: Boolean, attribute: 'is-list-overscroll-prevented'},
    error: {type: String, useDefault: true},

    /** Hint text to display under the list */
    hint: {type: Object, attribute: false},

    /** Whether the user can add an item; `add` configures the button */
    isAddEnabled: {type: Boolean, attribute: false},
    add: {type: Object, attribute: false},
    isCompact: {type: Boolean, attribute: 'is-compact'},
    customAnchor: {type: Function, attribute: false},
    isMoveOverflowEnabled: {type: Boolean, attribute: false},
    isScrollToActiveEnabled: {type: Boolean, attribute: false},

    isMultiple: {type: Boolean, attribute: false},

    /** The configuration of the multiple mode */
    multipleOptions: {type: Object, attribute: false},

    /** The selected item, or the items in the multiple mode */
    selected: {type: Object, attribute: false},
    tags: {type: Object, attribute: false},
    _shownData: {type: Array, state: true},
    _selected: {type: Object, state: true},
    _lastInteractedKey: {type: String, state: true},
    _filterValue: {type: String, state: true},
    _areShortcutsEnabled: {type: Boolean, state: true},
    _isPopupShown: {type: Boolean, state: true},
    _multipleMap: {type: Object, state: true},
    _addButton: {type: Object, state: true},
    _isFocused: {type: Boolean, state: true},
    _hasTopToolbar: {type: Boolean, state: true},
    _hasBottomToolbar: {type: Boolean, state: true},
    // Set without a render, so without an accessor
    isClickingSelect: {type: Boolean, attribute: false, noAccessor: true},
    uid: {type: String, attribute: false, noAccessor: true},
    shortcutsScope: {type: String, attribute: false, noAccessor: true},
    listId: {type: String, attribute: false, noAccessor: true},
    customNode: {type: Object, attribute: false, noAccessor: true},
    prevData: {type: Array, attribute: false, noAccessor: true},
    prevSelected: {type: Object, attribute: false, noAccessor: true},
    prevMultiple: {type: Boolean, attribute: false, noAccessor: true},
    prevShowPopup: {type: Boolean, attribute: false, noAccessor: true},

    internals: {type: Object, attribute: false, noAccessor: true},
    controlsHeight: {type: Object, attribute: false, noAccessor: true},
    i18n: {type: Object, attribute: false, noAccessor: true},
    activeItem: {type: Object, attribute: false, noAccessor: true},
    shortcutsMap: {type: Object, attribute: false, noAccessor: true},
    shortcutsController: {type: Object, attribute: false, noAccessor: true},
  };

  static styles = [chevronButtonStyles, styles];

  constructor() {
    super();
    this.internals = this.attachInternals();
    this.controlsHeight = new ContextConsumer(this, {context: controlsHeightContext, subscribe: true});
    this.i18n = new ContextConsumer(this, {context: i18nContext, subscribe: true});
    this.activeItem = activeItemContext.provide(this);
    this.shortcutsMap = {
      enter: this.handleEnter.bind(this),
      esc: this.handleEsc.bind(this),
      up: this.inputShortcutHandler.bind(this),
      down: this.inputShortcutHandler.bind(this),
      right: noop,
      left: noop,
      'shift+up': noop,
      'shift+down': noop,
      space: noop,
    };
    this.isClickingSelect = false;
    this.uid = getUID('select-');
    this.shortcutsScope = this.uid;
    this.shortcutsController = new ShortcutsController(this, {
      map: this.shortcutsMap,
      scope: this.shortcutsScope,
      disabled: true,
    });
    this.listId = `${this.uid}:list`;
    this.customNode = {};
    this.prevData = [];
    this.prevSelected = {};
    this.prevMultiple = false;
    this.prevShowPopup = false;
    this.data = [];
    this.isFilterEnabled = false;
    this.filterOptions = {};
    this.filterIcon = '';
    this.isMultiple = false;
    this.multipleOptions = {};
    this.isClearable = false;
    this.isLoading = false;
    this.disabled = false;
    this.type = 'BUTTON';
    this.size = 'M';
    this.targetElement = {};
    this.isSelectedShown = true;
    this.isAnyAllowed = false;
    this.isArrowShown = true;
    this.isPopupShown = false;
    this.maxHeight = 600;
    this.directions = defaultDirections;
    this.selected = {};
    this.label = '';
    this.selectedLabel = '';
    this.inputPlaceholder = '';
    this.hint = {};
    this.tags = {};
    this.ringPopupTarget = {};
    this.offset = 4;
    this.isRenderOptimizationEnabled = true;
    this.isListOverscrollPrevented = false;
    this.isCompact = false;
    this.isMoveOverflowEnabled = true;
    this.isScrollToActiveEnabled = true;
    this._shownData = [];
    this._selected = {};
    this._lastInteractedKey = '';
    this._filterValue = '';
    this._areShortcutsEnabled = false;
    this._isPopupShown = false;
    this._multipleMap = {};
    this._addButton = {};
    this._isFocused = false;
    this._hasTopToolbar = false;
    this._hasBottomToolbar = false;
    this.loadingMessage = '';
    this.notFoundMessage = '';
    this.labelType = '';
    this.height = '';
    this.ariaLabelledBy = '';
    this.error = '';
    this.minWidth = 0;
    this.top = 0;
    this.left = 0;
    this.isAddEnabled = false;
    this.add = {};
    this.getInitial = noInitial;
  }

  /** The node the popup is anchored to: the host, or the wrapper of the custom anchor */
  get node() {
    return this.type === 'CUSTOM' && isSet(this.customAnchor)
      ? this.customNode
      : this;
  }

  /** The popup (SelectPopup in React) */
  get popup() {
    return this.renderRoot.querySelector('ring-select-popup');
  }

  /** Focuses the target element, or the select's focusable element */
  focus() {
    const restoreFocusNode = this.targetElement instanceof Element
      ? this.targetElement
      : this.getFocusableElement();
    restoreFocusNode?.focus();
  }

  isInputMode() {
    return isInputMode(this.type);
  }

  getValueForFilter(selected) {
    return getValueForFilter(selected, this.type, this._filterValue);
  }

  getListItems(rawFilterString) {
    const {filteredData, addButton} = getListItems(this.getListItemsProps(), {selected: this._selected, multipleMap: this._multipleMap}, rawFilterString);
    this._addButton = addButton;

    return filteredData;
  }

  /** The filter value; sets it when a value is passed */
  filterValue(setValue) {
    if (typeof setValue === 'string') {
      this._filterValue = setValue;
    }
    return this._filterValue;
  }

  /** Sets the filter to the value of a ring-input `change` event (_filterChangeHandler in React) */
  filterChangeHandler(event) {
    // the select fires its own change event
    event.stopPropagation();
    this.setFilter(event.detail, event);
  }

  clearFilter(event) {
    this.setFilter('', event);
  }

  /** Clears the selection */
  clear(event) {
    event?.stopPropagation();
    const empty = !this.isMultiple
      ? {}
      : [];

    this._selected = empty;
    this._lastInteractedKey = '';
    this._filterValue = '';
    this.dispatchChange(empty, event);

    return false;
  }

  /** Opens the popup (_isPopupShown in React) */
  showPopupList() {
    if (!this.node) {
      return;
    }

    const shownData = this.getListItems(this.filterValue());
    this._isPopupShown = true;
    this._shownData = shownData;
  }

  /** Closes the popup (_hidePopup in React) */
  hidePopup(tryFocusAnchor) {
    if (this.node && this._isPopupShown) {
      this._isPopupShown = false;
      this._filterValue = this.isAnyAllowed
        ? this._filterValue
        : '';
      this._lastInteractedKey = '';

      if (tryFocusAnchor) {
        this.focus();
      }
    }
  }

  /** Toggles the popup (_clickHandler in React) */
  clickHandler() {
    if (!this.disabled) {
      if (this._isPopupShown) {
        this.hidePopup();
      } else {
        this.dispatch('before-open');
        this.showPopupList();
      }
    }
  }

  // getDerivedStateFromProps
  willUpdate(changed) {
    super.willUpdate(changed);
    if (!this.hasUpdated) {
      this._selected = !this.isMultiple
        ? {}
        : [];
      this._filterValue = isSet(this.filterOptions.value)
        ? this.filterOptions.value
        : '';
      this._isPopupShown = this.isPopupShown;
      this.prevShowPopup = this.isPopupShown;
      this.prevMultiple = this.isMultiple;
    }
    this.deriveState();
    this.updateHostState();
    this.updateToolbars();
  }

  // Without content the toolbars stay out of the slots of the popup, which counts them as content
  updateToolbars() {
    this._hasTopToolbar = !!this.querySelector(':scope > [slot=top-toolbar]');
    this._hasBottomToolbar = !!this.querySelector(':scope > [slot=bottom-toolbar]');
  }

  render() {
    const {_selected: selected, disabled, _addButton: addButton} = this;
    const {translate} = this.i18n.value || defaultI18nContext;
    const data = this.prependResetOption(this._shownData);
    const height = this.getHeight();
    const ariaLabel = this.getAriaLabel();
    const activeDescendant = this._isPopupShown
      ? this.activeItem.value
      : '';
    const hasSelectedIcon = !isArrayOf(selected) && !!selected?.icon;
    const hasClear = this.isClearable && !disabled && !this.selectionIsEmpty();
    const hasError = !!this.error;

    // Every type of select shows the same icons (INPUT and BUTTON) and the same popup
    const icons = html`<div class="icons" slot=${this.type === 'INPUT'
      ? 'after-input'
      : nothing}>${hasSelectedIcon
      ? html`<button
        title=${translate('toggleOptions')}
        type="button"
        class="selectedIcon"
        ?disabled=${disabled}
        @click=${this.clickHandler}
        style=${styleMap({backgroundImage: `url(${selected.icon})`})}
      ></button>`
      : nothing}${hasClear
      ? html`<ring-button
        title="Clear selection"
        class="clearIcon"
        @click=${this.handleClearClick}
        .height=${height}
        .icon=${closeIcon}
      ></ring-button>`
      : nothing}${this.isArrowShown
      ? html`<ring-button title=${translate('toggleOptions')} class="chevronButton" .icon=${chevronDownIcon} ?disabled=${disabled} .height=${height} @click=${this.clickHandler}></ring-button>`
      : nothing}</div>`;
    const iconsPadding = styleMap({'--ring-select-icons-padding': `${5 + [hasSelectedIcon, hasClear, this.isArrowShown].filter(Boolean).length * 20}px`});
    const popup = html`<ring-select-popup
      exportparts="popup"
      @mousedown=${this.mouseDownHandler}
      @mouseup=${this.mouseUpHandler}
      .data=${data}
      .message=${this.isLoading
        ? this.loadingMessage || translate('loading')
        : !this._shownData.length
          ? this.notFoundMessage || translate('noOptionsFound')
          : ''}
      .isLoading=${this.isLoading}
      .activeIndex=${this.getActiveIndex(data)}
      ?hidden=${!this._isPopupShown}
      .maxHeight=${this.maxHeight}
      .minWidth=${this.minWidth || 240}
      .directions=${this.directions}
      .top=${this.top}
      .left=${this.left}
      .offset=${this.offset}
      .isFilterEnabled=${!this.isInputMode() && this.isFilterEnabled}
      .filterOptions=${this.filterOptions}
      .filterIcon=${this.filterIcon}
      .isMultiple=${this.isMultiple}
      .multipleOptions=${this.multipleOptions}
      .filterValue=${this._filterValue}
      .anchorElement=${this.targetElement instanceof Element
        ? this.targetElement
        : this.node}
      .isInputMode=${this.isInputMode()}
      .selected=${selected}
      .tags=${this.tags}
      .isCompact=${this.isCompact}
      .isRenderOptimizationEnabled=${this.isRenderOptimizationEnabled}
      .ringPopupTarget=${this.ringPopupTarget}
      .isMoveOverflowEnabled=${this.isMoveOverflowEnabled}
      .isScrollToActiveEnabled=${this.isScrollToActiveEnabled}
      .direction=${this.dir || 'ltr'}
      .listId=${this.listId}
      .isListOverscrollPrevented=${this.isListOverscrollPrevented}
      @close-attempt=${this.onCloseAttempt}
      @select=${this.listSelectHandler}
      @select-all=${this.listSelectAllHandler}
      @filter=${this.popupFilterHandler}
      @clear=${this.popupClearHandler}
      @load-more=${this.loadMoreHandler}
      @empty-popup-enter=${this.onEmptyPopupEnter}
    ><slot name="top-toolbar" slot=${this._hasTopToolbar
      ? 'topbar'
      : nothing} @slotchange=${this.updateToolbars}></slot>${this._isPopupShown
      ? html`<div
        slot=${this._hasBottomToolbar || hasContent(addButton) || hasContent(this.hint)
          ? 'toolbar'
          : nothing}
        part="toolbar"
        class=${classMap({toolbar: this._hasBottomToolbar || hasContent(addButton)})}
      ><slot name="bottom-toolbar" @slotchange=${this.updateToolbars}></slot>${hasContent(addButton)
        ? html`<ring-button is-inline ?is-delayed=${addButton.delayed} class="button buttonSpaced" @click=${this.addHandler}>${addButton.prefix
          ? `${addButton.prefix} ${addButton.label}`
          : addButton.label}</ring-button>`
        : nothing}${hasContent(this.hint)
        ? html`<ring-list-hint>${this.hint}</ring-list-hint>`
        : nothing}</div>`
      : nothing}</ring-select-popup>`;

    if (this.type === 'INPUT' || this.type === 'INPUT_WITHOUT_CONTROLS') {
      return html`<ring-input
        part="outer-container"
        exportparts="input, container"
        class=${classMap({iconsPadding: this.type === 'INPUT'})}
        style=${this.type === 'INPUT'
          ? iconsPadding
          : nothing}
        .controlRole=${'combobox'}
        .ariaExpanded=${this._isPopupShown
          ? 'true'
          : 'false'}
        .ariaControls=${this.listId}
        .ariaActiveDescendant=${activeDescendant}
        .ariaLabel=${ariaLabel}
        .ariaLabelledBy=${this.ariaLabelledBy}
        .height=${this.height}
        autocomplete="off"
        @click=${this.inputClickHandler}
        @mousedown=${this.mouseDownHandler}
        @mouseup=${this.mouseUpHandler}
        ?disabled=${disabled}
        .value=${live(this._filterValue)}
        .hasBorder=${this.type === 'INPUT'}
        .size=${'FULL'}
        @change=${this.handleInputChange}
        @focusin=${this.focusHandler}
        @focusout=${this.blurHandler}
        .error=${hasError
          ? ''
          : nothing}
        .label=${this.type === 'INPUT'
          ? this.getLabel()
          : nothing}
        .placeholder=${this.inputPlaceholder}
        .enableShortcuts=${this._areShortcutsEnabled
          ? Object.keys({
            ...this.shortcutsMap,
            ...this.popup?.list?.getShortcutsMap(),
          })
          : ['esc']}
        .icon=${this.filterIcon || nothing}
      >${this.type === 'INPUT'
        ? icons
        : nothing}</ring-input>${popup}${hasError
        ? html`<div class="errorText">${this.error}</div>`
        : nothing}`;
    }

    if (this.type === 'BUTTON') {
      return html`${this.selectedLabel
        ? html`<ring-control-label type=${this.labelType || nothing} ?disabled=${disabled}>${this.selectedLabel}</ring-control-label>`
        : nothing}<div class="buttonContainer"><ring-button
        part="button"
        exportparts="button"
        .controlRole=${'combobox'}
        .ariaExpanded=${this._isPopupShown
          ? 'true'
          : 'false'}
        .ariaControls=${this.listId}
        .ariaActiveDescendant=${activeDescendant}
        aria-label=${ariaLabel}
        .ariaLabelledBy=${this.ariaLabelledBy}
        .height=${this.height}
        @click=${this.clickHandler}
        class=${classMap({
          buttonValue: true,
          buttonValueOpen: this._isPopupShown,
          buttonValueEmpty: this.selectionIsEmpty(),
          iconsPadding: true,
        })}
        style=${iconsPadding}
        ?disabled=${disabled}
      >${!isArrayOf(selected) && (selected?.avatar || selected?.showGeneratedAvatar)
        ? html`<ring-avatar class="avatar" .url=${typeof selected.avatar === 'string'
          ? selected.avatar
          : nothing} .username=${typeof selected.username === 'string'
          ? selected.username
          : nothing} .size=${20}></ring-avatar>`
        : nothing}${this.getPlaceholder()}</ring-button>${icons}</div>${popup}`;
    }

    if (this.type === 'INLINE') {
      return html`<ring-button
        is-inline
        is-dropdown
        class="anchor"
        part="button"
        exportparts="button"
        .controlRole=${'combobox'}
        .ariaExpanded=${this._isPopupShown
          ? 'true'
          : 'false'}
        .ariaControls=${this.listId}
        .ariaActiveDescendant=${activeDescendant}
        aria-label=${ariaLabel}
        .ariaLabelledBy=${this.ariaLabelledBy}
        @click=${this.clickHandler}
        ?disabled=${disabled}
        ?is-active=${this._isPopupShown}
      >${this.getPlaceholder()}</ring-button>${popup}`;
    }

    // CUSTOM: `customAnchor` renders the anchor and places the popup
    return isSet(this.customAnchor)
      ? this.customAnchor({
        wrapperProps: {ref: this.customNodeRef},
        buttonProps: {
          role: 'combobox',
          ariaExpanded: this._isPopupShown
            ? 'true'
            : 'false',
          ariaControls: this.listId,
          ariaActiveDescendant: activeDescendant,
          ariaLabel,
          ariaLabelledBy: this.ariaLabelledBy,
          disabled,
          children: this.getPlaceholder(),
          onClick: this.clickHandler,
        },
        popup,
      })
      : html`<span>${popup}</span>`;
  }

  // componentDidUpdate
  updated(changed) {
    super.updated(changed);
    this.shortcutsController.setProps({
      map: this.shortcutsMap,
      scope: this.shortcutsScope,
      disabled: !this._areShortcutsEnabled,
    });

    const {_isPopupShown: showPopup, prevShowPopup} = this;
    this.prevShowPopup = showPopup;
    if (prevShowPopup && !showPopup) {
      this.dispatch('close', this._selected);
    } else if (!prevShowPopup && showPopup) {
      this.dispatch('open');
    }

    // Not on the first update, where the previous value is missing
    const prevMultiple = changed.get('isMultiple');
    if (changed.has('isMultiple') && typeof prevMultiple === 'boolean' && prevMultiple !== this.isMultiple) {
      this.dispatch('change', {selected: this._selected});
    }
  }

  deriveState() {
    const {isMultiple: multiple, data, type, prevSelected, prevData, prevMultiple} = this;
    const filterValue = this._filterValue;
    this.prevData = data;
    this.prevSelected = this.selected;
    this.prevMultiple = multiple;

    if (data !== prevData) {
      const {filteredData, addButton} = getListItems(this.getListItemsProps(), {selected: this._selected, multipleMap: this._multipleMap}, filterValue);
      this._shownData = filteredData;
      this._addButton = addButton;

      if (isSet(this._selected)) {
        this._filterValue = getValueForFilter(this._selected, type, filterValue);
      }
    }

    let nextSelected;
    let selectedChanged = false;
    if (this.selected !== prevSelected) {
      nextSelected = isSet(this.selected)
        ? this.selected
        : !multiple
          ? {}
          : [];
      selectedChanged = true;
      this._filterValue = getValueForFilter(nextSelected, type, filterValue);
    }

    if (prevMultiple !== multiple) {
      nextSelected = !multiple
        ? {}
        : [];
      selectedChanged = true;
    }

    if (multiple && !isSet(nextSelected)) {
      selectedChanged = false;
    }

    if (selectedChanged) {
      this._selected = nextSelected;
    }

    const selected = this._selected;
    if (isArrayOf(selected)) {
      this._multipleMap = buildMultipleMap(selected);
      const {filteredData, addButton} = getListItems(this.getListItemsProps(), {selected, multipleMap: this._multipleMap}, filterValue);
      this._shownData = filteredData;
      this._addButton = addButton;
    }

    if (!isSet(this.selected) || isArrayOf(this.selected) && !this.selected.length) {
      this._lastInteractedKey = '';
    }
  }

  updateHostState() {
    const height = this.getHeight();
    const custom = this.type === 'CUSTOM';
    const states = {
      custom,
      inputMode: this.isInputMode(),
      buttonMode: this.type === 'BUTTON',
      disabled: this.disabled && !custom,
      heightS: !custom && height === 'S',
      heightL: !custom && height === 'L',
    };
    for (const size of ['AUTO', 'S', 'M', 'L', 'FULL']) {
      this.toggleState(`size${size}`, !custom && this.type !== 'INLINE' && this.size === size);
    }
    for (const [state, on] of Object.entries(states)) {
      this.toggleState(state, on);
    }
  }

  // The input, the button, or the element of a custom anchor that takes `buttonProps` (its combobox)
  getFocusableElement() {
    if (this.type === 'INPUT' || this.type === 'INPUT_WITHOUT_CONTROLS') {
      return this.renderRoot.querySelector('ring-input');
    }
    if (this.type === 'CUSTOM') {
      const elements = this.customNode instanceof Element
        ? this.customNode.querySelectorAll('*')
        : [];
      return [...elements].find(element => element.role === 'combobox'
        || 'controlRole' in element && element.controlRole === 'combobox');
    }
    return this.renderRoot.querySelector('[part=button]');
  }

  toggleState(state, on) {
    if (on) {
      this.internals.states.add(state);
    } else {
      this.internals.states.delete(state);
    }
  }

  getListItemsProps() {
    return {
      data: this.data,
      type: this.type,
      allowAny: this.isAnyAllowed,
      isFilterEnabled: this.isFilterEnabled,
      filterOptions: this.filterOptions,
      multiple: this.isMultiple,
      multipleConfig: this.multipleOptions,
      isAddEnabled: this.isAddEnabled,
      add: this.add,
    };
  }

  dispatch(type, detail) {
    this.dispatchEvent(new CustomEvent(type, {bubbles: true, composed: true, detail}));
  }

  handleEnter() {
    if (hasContent(this._addButton) && !this._shownData.length) {
      this.addHandler();
    }

    this.dispatch('done');

    if (!this.popup?.isVisible() && this.isAnyAllowed) {
      return true;
    }

    return false;
  }

  handleEsc(event) {
    if (!this.popup?.isVisible()) {
      return true;
    }
    const initial = this.getInitial();
    if (this.isMultiple || !initial) {
      event.preventDefault?.();
      return false;
    }

    const selected = {
      key: Math.random(),
      label: initial,
    };

    this._selected = selected;
    this._filterValue = this.getValueForFilter(selected);
    this.dispatchChange(selected, event);
    this.dispatch('reset');

    return false;
  }

  inputShortcutHandler() {
    if (this._isFocused && this.popup && !this.popup.isVisible()) {
      this.clickHandler();
    }
    return false;
  }

  getActiveIndex(items) {
    const {_selected: selected, _lastInteractedKey: lastInteractedKey} = this;

    if (typeof lastInteractedKey === 'string' || typeof lastInteractedKey === 'number') {
      const index = items.findIndex(item => item.key === lastInteractedKey && !(item.isResetItem || List.isItemType(0, item)));
      if (index >= 0) {
        return index;
      }
    }
    let selectedItems = [];

    if (isArrayOf(selected)) {
      selectedItems = selected;
    } else if (isSet(selected)) {
      selectedItems = [selected];
    }

    const lastSelected = selectedItems.at(-1);
    if (lastSelected) {
      const index = items.findIndex(item => item.key === lastSelected.key);
      if (index >= 0) {
        return index;
      }
    }

    return -1;
  }

  getResetOption() {
    const isOptionsSelected = isArrayOf(this._selected) && !!this._selected.length;
    const {reset} = this.tags;
    if (!isOptionsSelected || !('reset' in this.tags)) {
      return;
    }

    return {
      isResetItem: true,
      separator: reset.separator,
      key: typeof reset.label === 'string' || typeof reset.label === 'number'
        ? reset.label
        : '',
      rgItemType: 4,
      template: html`<ring-button is-inline class="button" .height=${'S'}>${reset.label}</ring-button>`,
      glyph: reset.glyph,
      onClick: this.handleReset.bind(this),
    };
  }

  handleReset(_item, event) {
    this.clear(event);
    this.clearFilter();
    this.dispatch('filter', '');
    this._shownData = this._shownData.slice(this.tags.reset.separator
      ? 2
      : 1);
    this._multipleMap = {};
    this.redrawPopup();
  }

  prependResetOption(shownData) {
    const resetOption = this.getResetOption();
    if (resetOption) {
      const resetItems = [resetOption];
      if (resetOption.separator) {
        resetItems.push({
          key: `${resetOption.key}-separator`,
          rgItemType: 0,
        });
      }
      return [...resetItems, ...shownData];
    }
    return shownData;
  }

  setFilter(value, event) {
    if (this.isInputMode() && !this._isFocused) {
      return;
    }

    if (value === this._filterValue) {
      return;
    }

    const filterValue = value.replace(/^\s+/gu, '');
    this.dispatch('filter', filterValue);
    if (this.isAnyAllowed) {
      const fakeSelected = {
        key: Math.random(),
        label: filterValue,
      };
      this._selected = !filterValue
        ? {}
        : fakeSelected;
      this.dispatch('select', {selected: fakeSelected, event});
      this.dispatchChange(fakeSelected, event);
    }
    if (!this.popup?.isVisible()) {
      this.dispatch('before-open');
    }

    this._filterValue = filterValue;
    this.showPopupList();
  }

  redrawPopup() {
    if (this.isMultiple) {
      setTimeout(function later(host) {
        // setTimeout solves events order and bubbling issue
        if (host.isInputMode()) {
          host.clearFilter();
        }
        host.showPopupList();
      }, 0, this);
    }
  }

  dispatchChange(selected, event) {
    this.dispatch('change', {selected, event});
  }

  selectionIsEmpty() {
    return isArrayOf(this._selected) && !this._selected.length || !isSet(this._selected);
  }

  getLabel() {
    return this.label || this.selectedLabel || 'Select an option';
  }

  /** The name of the combobox: what is selected, after the `label` that says what the select is for */
  getAriaLabel() {
    const shown = this.getPlaceholder();
    return !this.label || this.selectionIsEmpty() || shown.startsWith(this.label)
      ? shown
      : `${this.label}: ${shown}`;
  }

  getPlaceholder() {
    if (this.selectionIsEmpty()) {
      return this.label || 'Select an option';
    }
    return this.getSelectedString() || '';
  }

  getSelectedString() {
    const selected = this._selected;
    if (isArrayOf(selected)) {
      return selected
        .map(getItemLabel)
        .filter(label => !!label)
        .join(', ');
    }
    return isSet(selected)
      ? getItemLabel(selected)
      : '';
  }

  getHeight() {
    const contextHeight = this.controlsHeight.value;
    return this.height || (typeof contextHeight === 'function'
      ? contextHeight()
      : contextHeight || getGlobalControlsHeight());
  }

  customNodeRef(el) {
    this.customNode = el || {};
  }

  focusHandler(event) {
    // onFocus of the <input>: focus of the icons in the after-input slot does not count
    if (!(event.target instanceof Input)) {
      return;
    }
    this._areShortcutsEnabled = true;
    this._isFocused = true;
  }

  mouseDownHandler() {
    if (this.isInputMode()) {
      this.isClickingSelect = true;
    }
  }

  mouseUpHandler() {
    if (this.isInputMode()) {
      this.isClickingSelect = false;
    }
  }

  blurHandler(event) {
    if (!(event.target instanceof Input)) {
      return;
    }
    const {popup} = this;

    if (popup?.isVisible() && !popup.isClickingPopup && !this.isClickingSelect) {
      window.setTimeout(function later(host) {
        host._isPopupShown = false;
      }, 0, this);
    }

    if (!popup?.isClickingPopup) {
      this._areShortcutsEnabled = false;
      this._isFocused = false;
    }
  }

  onEmptyPopupEnter(event) {
    event.stopPropagation();
    if (hasContent(this._addButton)) {
      this.addHandler();
    }
  }

  addHandler() {
    const value = this.filterValue();
    this.hidePopup();
    this.dispatch('add', value);
  }

  // onClick of the <input> in the INPUT modes
  inputClickHandler(event) {
    const [origin] = event.composedPath();
    if (origin instanceof HTMLInputElement) {
      this.clickHandler();
    }
  }

  popupFilterHandler(event) {
    event.stopPropagation();
    this.setFilter(event.detail, event);
  }

  popupClearHandler(event) {
    event.stopPropagation();
    this.clearFilter(event);
  }

  loadMoreHandler(event) {
    event.stopPropagation();
    this.dispatch('load-more');
  }

  listSelectHandler(event) {
    event.stopPropagation();
    const {item, event: selectEvent, tryKeepOpen: keepOpen} = event.detail;
    this.selectItem(item, selectEvent, keepOpen);
  }

  selectItem(selected, event, keepOpen) {
    if (this.disabled) {
      return;
    }

    const isSelectItemEvent = event.type === 'select' || event.type === 'keydown';
    if (isSelectItemEvent) {
      event.preventDefault();
    }

    if (!(List.isItemType(2, selected) || List.isItemType(4, selected)) || selected.disabled || selected.isResetItem) {
      return;
    }

    const lastInteractedKey = selected.key;

    // Not in Ring UI: a click on a label keeps the popup open too, to select more
    const tryKeepOpen = keepOpen || this.isMultiple;

    if (!tryKeepOpen) {
      this.hidePopup(isSelectItemEvent);
    }

    if (!this.isMultiple) {
      this._selected = selected;
      this._lastInteractedKey = selected.key;
      const newFilterValue = this.isInputMode() && this.isSelectedShown
        ? getItemLabel(selected)
        : '';
      this.filterValue(newFilterValue);
      this.dispatch('filter', newFilterValue);
      this.dispatch('select', {selected, event});
      this.dispatchChange(selected, event);
      return;
    }

    const currentSelection = isArrayOf(this._selected)
      ? this._selected
      : [];
    const wasSelected = this._multipleMap[selected.key];
    const nextSelection = wasSelected
      ? currentSelection.filter(item => item.key !== selected.key)
      : [...currentSelection, selected];

    this._filterValue = '';
    this._selected = nextSelection;
    this._lastInteractedKey = tryKeepOpen
      ? lastInteractedKey
      : '';

    const {multipleOptions: multiple} = this;
    if (isSet(multiple.limit) && multiple.limit && nextSelection.length === multiple.limit) {
      this._shownData = this._shownData.map(item => {
        return nextSelection.some(selectedItem => selectedItem.key === item.key)
          ? item
          : {...item, disabled: true};
      });
    }

    if (wasSelected) {
      this._multipleMap = Object.fromEntries(Object.keys(this._multipleMap)
        .filter(key => key !== String(selected.key))
        .map(key => [key, true]));
      this.dispatch('deselect', selected);
    } else {
      this._multipleMap = {...this._multipleMap, [selected.key]: true};
      this.dispatch('select', {selected, event});
    }

    this.dispatchChange(nextSelection, event);

    if (tryKeepOpen) {
      this.redrawPopup();
    }
  }

  listSelectAllHandler(event) {
    event.stopPropagation();
    const isSelectAll = event.detail;

    const currentSelection = isArrayOf(this._selected)
      ? this._selected
      : [];
    let nextSelection = [];

    if (isSelectAll) {
      nextSelection = this.data.filter(item => (List.isItemType(2, item) || List.isItemType(4, item)) && !item.disabled);
      const propsSelected = isArrayOf(this.selected)
        ? this.selected
        : [];
      nextSelection
        .filter(item => !propsSelected.some(selectedItem => item.key === selectedItem.key))
        .forEach(item => {
          this.dispatch('select', {selected: item});
        });
    } else {
      currentSelection.forEach(item => {
        this.dispatch('deselect', item);
      });
    }

    this.dispatchChange(nextSelection);

    this._filterValue = '';
    this._selected = nextSelection;
    this._shownData = this._shownData.map(item => ({...item, checkbox: isSelectAll}));
    this._multipleMap = isSelectAll
      ? buildMultipleMap(this.data.filter(item => !item.disabled))
      : {};
    this.redrawPopup();
  }

  onCloseAttempt(event) {
    event.stopPropagation();
    const {event: originalEvent, isEsc} = event.detail;
    if (this.isInputMode() && !this.isAnyAllowed) {
      if (!this.isSelectedShown || !isSet(this._selected) || this.isMultiple) {
        this.clearFilter();
      } else if (!isArrayOf(this._selected)) {
        this.filterValue(getItemLabel(this._selected));
      }
    }

    const [target] = typeof originalEvent?.composedPath === 'function'
      ? originalEvent.composedPath()
      : [];

    if (!(hasContent(this.tags) && target instanceof Element && target.matches('ring-button[part=remove-button]'))) {
      this.hidePopup(isEsc);
    }
  }

  handleClearClick(event) {
    this.clear(event);
  }

  handleInputChange(event) {
    this.filterChangeHandler(event);
  }
}
