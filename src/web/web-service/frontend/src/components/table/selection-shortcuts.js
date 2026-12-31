/**
 * selectionShortcutsHOC: the keyboard shortcuts that move the focus and change the selection of a Table or a
 * DataList. `getShortcutsMap()` returns the map for a ShortcutsController.
 */
export default class SelectionShortcuts {
  shortcutsMap = {
    up: this.handleUpPress.bind(this),
    down: this.handleDownPress.bind(this),
    shift: this.handleShiftKeyDown.bind(this),
    'shift+up': this.handleShiftUpPress.bind(this),
    'shift+down': this.handleShiftDownPress.bind(this),
    home: this.handleHomePress.bind(this),
    end: this.handleEndPress.bind(this),
    space: this.handleSpacePress.bind(this),
    esc: this.handleEscPress.bind(this),
    'command+a': this.handleCmdAPress.bind(this),
    'ctrl+a': this.handleCmdAPress.bind(this),
  };

  constructor(host) {
    this.host = host;
  }

  /** `{...shortcutsMap, ...shortcuts}`, the same object while `shortcuts` does not change */
  getShortcutsMap() {
    const {shortcuts} = this.host;
    if (!this.mergedMap || this.mergedShortcuts !== shortcuts) {
      this.mergedShortcuts = shortcuts;
      this.mergedMap = {...this.shortcutsMap, ...shortcuts};
    }
    return this.mergedMap;
  }

  handleUpPress(event) {
    const newSelection = this.host.selection.moveUp();

    if (newSelection) {
      this.host.changeSelection(newSelection);
    }

    event.preventDefault?.();
    return false;
  }

  handleDownPress(event) {
    const newSelection = this.host.selection.moveDown();

    if (newSelection) {
      this.host.changeSelection(newSelection);
    }

    event.preventDefault?.();
    return false;
  }

  handleShiftKeyDown() {
    const {selection} = this.host;

    this.shiftSelectionMode = selection.isSelected(selection.getFocused())
      ? 'deletion'
      : 'addition';
    return false;
  }

  shiftSelect(selection) {
    if (this.shiftSelectionMode === 'addition') {
      return selection.select();
    }
    return selection.deselect();
  }

  handleShiftUpPress(event) {
    event.preventDefault();
    const {selectable, selection} = this.host;

    if (!selectable) {
      return false;
    }

    const newSelection = this.shiftSelect(selection);
    this.host.changeSelection(newSelection.moveUp() || newSelection);
    return false;
  }

  handleShiftDownPress(event) {
    event.preventDefault();
    const {selectable, selection} = this.host;

    if (!selectable) {
      return false;
    }

    const newSelection = this.shiftSelect(selection);
    this.host.changeSelection(newSelection.moveDown() || newSelection);
    return false;
  }

  handleHomePress(event) {
    const newSelection = this.host.selection.moveStart();
    if (newSelection) {
      this.host.changeSelection(newSelection);
    }

    event.preventDefault?.();
    return false;
  }

  handleEndPress(event) {
    const newSelection = this.host.selection.moveEnd();
    if (newSelection) {
      this.host.changeSelection(newSelection);
    }

    event.preventDefault?.();
    return false;
  }

  handleSpacePress(event) {
    const {selectable, selection} = this.host;

    if (!selectable) {
      return true;
    }

    this.host.changeSelection(selection.toggleSelection());
    event.preventDefault?.();
    return false;
  }

  handleEscPress() {
    this.host.changeSelection(this.host.selection.reset());
    return false;
  }

  handleCmdAPress(event) {
    const {selectable, selection} = this.host;

    if (!selectable) {
      return true;
    }

    this.host.changeSelection(selection.selectAll());
    event.preventDefault?.();
    return false;
  }
}
