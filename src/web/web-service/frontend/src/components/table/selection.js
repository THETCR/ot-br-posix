function defaultGetKey(item) {
  // Default behavior stays backward compatible: use item's "id" if present
  if ('id' in item && (typeof item.id === 'string' || typeof item.id === 'number')) {
    return item.id;
  }
  // If there's no id provided on item and no getKey supplied, fail fast with a clear message
  throw new Error('Selection: getKey is required when items have no "id" property');
}

/** A Set without duplicates, as an array: the items keep their order. */
export function unique(items) {
  return [...new Set(items)];
}

// `data` is only missing when cloneWith has no new data
function buildData(data) {
  return unique(data || []);
}

function buildSelected(_data, selected) {
  return selected;
}

/**
 * Immutable selection and focus state of a Table: every change returns a new Selection.
 *
 * The members are readonly arrow-function properties and the item sets readonly arrays, so a Selection is a
 * readonly parameter type. Subclasses override `create`, `_buildData` and `_buildSelected`.
 */
export default class Selection {
  // The data of a plain table is its items
  _buildData = buildData;

  // The selected items stay as they are
  _buildSelected = buildSelected;

  constructor({
    data = [],
    selected = [],
    focused,
    getKey = defaultGetKey,
    getChildren = () => [],
    isItemSelectable = () => true,
  } = {}) {
    this._rawData = data;
    this._getChildren = getChildren;

    this._selected = unique(selected);
    this._focused = focused;
    this._getKey = getKey;
    this._isItemSelectable = isItemSelectable;
  }

  /** The items in navigation order (computed on access: subclasses build it from their own fields). */
  get _data() {
    return this._buildData(this._rawData);
  }

  cloneWith(config) {
    return this.create(this.cloneState(config));
  }

  focus(value) {
    return this.cloneWith({focused: value});
  }

  moveUp() {
    const focused = this._focused;
    const data = this._data;

    if (!focused) {
      return this.cloneWith({focused: data.at(-1)});
    }

    const nextItem = data[data.indexOf(focused) - 1];
    if (nextItem) {
      return this.cloneWith({focused: nextItem});
    }

    return;
  }

  moveDown() {
    const focused = this._focused;
    const data = this._data;

    if (!focused) {
      return this.cloneWith({focused: data[0]});
    }

    const nextItem = data[data.indexOf(focused) + 1];
    if (nextItem) {
      return this.cloneWith({focused: nextItem});
    }

    return;
  }

  moveStart() {
    const data = this._data;

    if (data.length) {
      return this.cloneWith({focused: data[0]});
    }

    return;
  }

  moveEnd() {
    const data = this._data;

    if (data.length) {
      return this.cloneWith({focused: data.at(-1)});
    }

    return;
  }

  select(value = this._focused) {
    if (!value || !this._isItemSelectable(value)) {
      return this;
    }

    return this.cloneWith({selected: [...this._selected, value]});
  }

  deselect(value = this._focused) {
    if (!value || !this._isItemSelectable(value)) {
      return this;
    }

    return this.cloneWith({selected: this._selected.filter(item => item !== value)});
  }

  toggleSelection(value = this._focused) {
    if (this.isSelected(value)) {
      return this.deselect(value);
    }
    return this.select(value);
  }

  selectAll() {
    return this.cloneWith({selected: this._data});
  }

  resetFocus() {
    // cloneState keeps the focus when none is given, as it did for null
    return this.cloneWith({});
  }

  resetSelection() {
    return this.cloneWith({selected: []});
  }

  reset() {
    return this.resetFocus().resetSelection();
  }

  isFocused(value) {
    return this._focused === value;
  }

  isSelected(value) {
    return !!value && this._selected.includes(value);
  }

  getFocused() {
    return this._focused;
  }

  getSelected() {
    return new Set(this._selected);
  }

  getActive() {
    if (this._selected.length) {
      return new Set(this._selected);
    }
    if (this._focused) {
      return new Set([this._focused]);
    }
    return new Set();
  }

  /** The data, selection and focus of cloneWith's clone */
  cloneState({data, selected, focused}) {
    const newData = data || this._rawData;

    let newSelected = this._selected;
    if (data && !selected) {
      const kept = this._buildData(newData).filter(item => this._selected.some(it => this._getKey(item) === this._getKey(it)));
      newSelected = this._buildSelected(this._buildData(newData), kept);
    } else if (selected) {
      newSelected = selected;
    }
    newSelected = newSelected.filter(item => this._isItemSelectable(item));

    const newFocused = !focused
      ? this._focused
      : focused;

    return {
      data: newData,
      selected: newSelected,
      focused: data && !focused
        ? this._buildData(data).find(item => !!this._focused && this._getKey(item) === this._getKey(this._focused))
        : newFocused,
    };
  }

  /** React's `new this.constructor(config)` with the callbacks of this selection: subclasses return their own type. */
  create(state) {
    return new Selection({
      ...state,
      getKey: this._getKey,
      getChildren: this._getChildren,
      isItemSelectable: this._isItemSelectable,
    });
  }
}
