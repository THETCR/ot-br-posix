import scheduleRAF from '../global/schedule-raf';

const voiceover = {
  item: position => `You are currently at a draggable item at position ${position}. Press space bar to lift.`,
  lifted: position => `You have lifted item at position ${position}. Press j to move down, k to move up, space bar to drop and escape to cancel.`,
  moved: (position, up) => `You have moved the lifted item ${up
    ? 'up'
    : 'down'} to position ${position}. Press j to move down, k to move up, space bar to drop and escape to cancel.`,
  dropped: (from, to) => `You have dropped the item. It has moved from position ${from} to ${to}.`,
  canceled: position => `You have cancelled the movement. The item has returned to its starting position of ${position}.`,
};

/** The aria-roledescription react-movable's List gives an item */
export function getItemRoleDescription(index) {
  return voiceover.item(index + 1);
}

function getTranslateOffset(element) {
  const style = window.getComputedStyle(element);
  return Math.max(parseInt(style.marginTop, 10), parseInt(style.marginBottom, 10)) + element.getBoundingClientRect().height;
}

function resetTransform(element) {
  element?.style.removeProperty('transform');
}

function transformItem(element, offsetY = 0, offsetX = 0) {
  if (!element) {
    return;
  }
  if (typeof offsetY !== 'number' || typeof offsetX !== 'number') {
    element.style.removeProperty('transform');
    return;
  }
  element.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
}

function setItemTransition(element, duration, timing) {
  if (element) {
    element.style.transition = `transform ${duration}ms${typeof timing !== 'string'
      ? ''
      : ` ${timing}`}`;
  }
}

// Returns the "slot" for the targetValue, aka where it should go in an ordered "array", it starts with -1 index
function binarySearch(array, targetValue) {
  let min = 0;
  let max = array.length - 1;
  while (min <= max) {
    const guess = Math.floor((max + min) / 2);
    const current = array[guess];
    const following = array[guess + 1];
    if (typeof current !== 'number' || typeof following !== 'number' || current <= targetValue && following >= targetValue) {
      return guess;
    }
    if (current < targetValue && following < targetValue) {
      min = guess + 1;
    } else {
      max = guess - 1;
    }
  }
  return -1;
}

function sum(values) {
  return values.reduce((a, b) => a + b, 0);
}

/**
 * The drag-and-drop reordering of react-movable's List (used by Table for `draggable` rows) as a reactive
 * controller: a mouse or touch drag on an item's `[data-movable-handle]` lifts a fixed-position copy of the item (the
 * ghost, which the host renders while `itemDragged` is set), the other items move aside with transforms, and the
 * drop calls `onChange`. The keyboard reordering is kept too: space lifts and drops a focused item, j/k or the
 * arrows move it, escape cancels.
 */
export default class MovableListController {
  itemDragged = -1;

  selectedItem = -1;

  liveText = '';

  targetX = 0;

  targetY = 0;

  targetHeight = 0;

  targetWidth = 0;

  initialX = 0;

  initialY = 0;

  topOffsets = [];

  itemTranslateOffsets = [];

  initialYOffset = 0;

  lastYOffset = 0;

  needle = -1;

  afterIndex = -2;

  scheduleMouseMove = scheduleRAF();

  scheduleEnd = scheduleRAF();

  scheduleDrop = scheduleRAF();

  pointerX = 0;

  pointerY = 0;

  constructor(host, options) {
    this.host = host;
    this.options = options;
    this.onMoveFrame = this.moveToPointer.bind(this);
    this.onEndFrame = this.onEnd.bind(this);
    this.onDropFrame = this.animateDrop.bind(this);
    host.addController(this);
  }

  hostConnected() {
    this.calculateOffsets();
  }

  hostDisconnected() {
    this.removeDocumentListeners();
    window.clearTimeout(this.dropTimeout);
  }

  /** The style react-movable's List gives an item */
  getItemStyle(index) {
    return {
      userSelect: 'none',
      boxSizing: 'border-box',
      position: 'relative',
      ...index === this.itemDragged
        ? {visibility: 'hidden'}
        : {},
      zIndex: index === this.selectedItem
        ? 5000
        : 0,
    };
  }

  /** The style of the ghost: fixed over the lifted item */
  getGhostStyle() {
    return {
      userSelect: 'none',
      boxSizing: 'border-box',
      position: 'fixed',
      top: `${this.targetY}px`,
      left: `${this.targetX}px`,
      width: `${this.targetWidth}px`,
      height: `${this.targetHeight}px`,
      marginTop: '0',
    };
  }

  /** The keydown listener of an item: the keyboard reordering */
  handleKeyDown(event) {
    if (event.target !== event.currentTarget) {
      return;
    }
    const {selectedItem} = this;
    const index = this.getTargetIndex(event);
    if (index === -1) {
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      this.handleSpace(selectedItem, index);
    }
    const dragged = this.getChildren()[selectedItem];
    if ((event.key === 'ArrowDown' || event.key === 'j') && dragged && this.needle < this.options.getValuesCount() - 1) {
      event.preventDefault();
      this.needle++;
      this.animateItems({needle: this.needle, movedItem: selectedItem, offset: getTranslateOffset(dragged), animateMovedItem: true});
      this.liveText = voiceover.moved(this.needle + 1, false);
      this.host.requestUpdate();
    }
    if ((event.key === 'ArrowUp' || event.key === 'k') && dragged && this.needle > 0) {
      event.preventDefault();
      this.needle--;
      this.animateItems({needle: this.needle, movedItem: selectedItem, offset: getTranslateOffset(dragged), animateMovedItem: true});
      this.liveText = voiceover.moved(this.needle + 1, true);
      this.host.requestUpdate();
    }
    if (event.key === 'Escape' && selectedItem > -1) {
      this.resetItems();
      this.selectedItem = -1;
      this.liveText = voiceover.canceled(selectedItem + 1);
      this.needle = -1;
      this.host.requestUpdate();
    }
    if ((event.key === 'Tab' || event.key === 'Enter') && selectedItem > -1) {
      event.preventDefault();
    }
  }

  /** The mousedown and touchstart listener of the list: starts a drag on an item's handle */
  handleDragStart(event) {
    if (typeof this.dropTimeout === 'number' && this.itemDragged > -1) {
      window.clearTimeout(this.dropTimeout);
      this.finishDrop();
    }
    const point = 'touches' in event
      ? event.touches[0]
      : event;
    if (!point || !('touches' in event) && event.button !== 0) {
      return;
    }
    const index = this.getTargetIndex(event);
    const listItemTouched = this.getChildren()[index];
    if (index === -1 || !listItemTouched) {
      if (this.selectedItem !== -1) {
        this.selectedItem = -1;
        this.finishDrop();
      }
      return;
    }
    const handle = listItemTouched.querySelector('[data-movable-handle]');
    if (!handle || !(event.target instanceof Node) || !handle.contains(event.target)) {
      return;
    }
    event.preventDefault();
    if ('touches' in event) {
      listItemTouched.style.touchAction = 'none';
      document.addEventListener('touchmove', this, {passive: false});
      document.addEventListener('touchend', this, {passive: false});
      document.addEventListener('touchcancel', this, {passive: false});
    } else {
      document.addEventListener('mousemove', this);
      document.addEventListener('mouseup', this);
    }
    this.onStart(listItemTouched, point, index);
  }

  getChildren() {
    const list = this.options.getList();
    return list
      ? [...list.children].filter(child => child instanceof HTMLElement)
      : [];
  }

  calculateOffsets() {
    this.topOffsets = this.getChildren().map(item => item.getBoundingClientRect().top);
    this.itemTranslateOffsets = this.getChildren().map(item => getTranslateOffset(item));
  }

  getTargetIndex(event) {
    const {target} = event;
    return this.getChildren().findIndex(child => target instanceof Node && (child === target || child.contains(target)));
  }

  removeDocumentListeners() {
    document.removeEventListener('mousemove', this);
    document.removeEventListener('mouseup', this);
    document.removeEventListener('touchmove', this);
    document.removeEventListener('touchend', this);
    document.removeEventListener('touchcancel', this);
  }

  onStart(target, {clientX, clientY}, index) {
    if (this.selectedItem > -1) {
      this.selectedItem = -1;
      this.needle = -1;
    }

    const targetRect = target.getBoundingClientRect();
    const targetStyles = window.getComputedStyle(target);
    this.calculateOffsets();
    this.initialYOffset = window.scrollY;
    this.lastYOffset = window.scrollY;
    this.itemDragged = index;
    this.targetX = targetRect.left - parseInt(targetStyles.marginLeft, 10);
    this.targetY = targetRect.top - parseInt(targetStyles.marginTop, 10);
    this.targetHeight = targetRect.height;
    this.targetWidth = targetRect.width;
    this.initialX = clientX;
    this.initialY = clientY;
    this.host.requestUpdate();
  }

  onMove(clientX, clientY) {
    if (this.itemDragged === -1) {
      return;
    }
    transformItem(this.options.getGhost(), clientY - this.initialY, clientX - this.initialX);
    this.moveOtherItems();
  }

  moveOtherItems() {
    const ghost = this.options.getGhost();
    const dragged = this.getChildren()[this.itemDragged];
    if (!ghost || !dragged) {
      return;
    }
    const targetRect = ghost.getBoundingClientRect();
    const itemVerticalCenter = targetRect.top + targetRect.height / 2;
    const offset = getTranslateOffset(dragged);
    const currentYOffset = window.scrollY;
    // adjust offsets if scrolling happens during the item movement
    if (this.initialYOffset !== currentYOffset) {
      this.topOffsets = this.topOffsets.map(top => top - (currentYOffset - this.initialYOffset));
      this.initialYOffset = currentYOffset;
    }
    this.afterIndex = binarySearch(this.topOffsets, itemVerticalCenter);
    this.animateItems({
      needle: this.afterIndex === -1
        ? 0
        : this.afterIndex,
      movedItem: this.itemDragged,
      offset,
    });
  }

  animateItems({needle, movedItem, offset, animateMovedItem = false}) {
    this.getChildren().forEach((item, i) => {
      setItemTransition(item, 300);
      if (movedItem === i && animateMovedItem) {
        if (movedItem === needle) {
          resetTransform(item);
          return;
        }
        transformItem(item, movedItem < needle
          ? sum(this.itemTranslateOffsets.slice(movedItem + 1, needle + 1))
          : -sum(this.itemTranslateOffsets.slice(needle, movedItem)));
      } else if (movedItem < needle && i > movedItem && i <= needle) {
        transformItem(item, -offset);
      } else if (i < movedItem && movedItem > needle && i >= needle) {
        transformItem(item, offset);
      } else {
        resetTransform(item);
      }
    });
  }

  resetItems() {
    this.getChildren().forEach(item => {
      setItemTransition(item, 0);
      resetTransform(item);
      item.style.touchAction = '';
    });
  }

  onEnd() {
    this.removeDocumentListeners();
    if (this.afterIndex !== -2) {
      // animate drop
      this.scheduleDrop(this.onDropFrame);
    }
    this.dropTimeout = window.setTimeout(function finishDrop(host) {
      host.finishDrop();
    }, this.afterIndex === -2
      ? 0
      : 300, this);
  }

  animateDrop() {
    const ghost = this.options.getGhost();
    setItemTransition(ghost, 300, 'cubic-bezier(.2,1,.1,1)');
    if (this.afterIndex < 1 && !this.itemDragged) {
      transformItem(ghost, 0, 0);
    } else {
      const shift = this.itemDragged < this.afterIndex
        ? sum(this.itemTranslateOffsets.slice(this.itemDragged + 1, this.afterIndex + 1))
        : -sum(this.itemTranslateOffsets.slice(Math.max(this.afterIndex, 0), this.itemDragged));
      // compensate window scroll
      transformItem(ghost, -(window.scrollY - this.lastYOffset) + shift, 0);
    }
  }

  moveToPointer() {
    this.onMove(this.pointerX, this.pointerY);
  }

  finishDrop() {
    const oldIndex = this.itemDragged;
    const hasChanged = this.afterIndex > -2 && oldIndex !== this.afterIndex;
    const newIndex = hasChanged
      ? Math.max(this.afterIndex, 0)
      : oldIndex;
    if (hasChanged) {
      this.options.onChange({oldIndex, newIndex});
    }
    this.resetItems();
    this.itemDragged = -1;
    this.afterIndex = -2;
    this.host.requestUpdate();
  }

  handleSpace(selectedItem, index) {
    if (selectedItem === index) {
      if (selectedItem !== this.needle) {
        this.resetItems();
        this.options.onChange({oldIndex: selectedItem, newIndex: this.needle});
        this.getChildren()[this.needle]?.focus();
      }
      this.selectedItem = -1;
      this.liveText = voiceover.dropped(selectedItem + 1, this.needle + 1);
      this.needle = -1;
    } else {
      this.selectedItem = index;
      this.liveText = voiceover.lifted(index + 1);
      this.needle = index;
      this.calculateOffsets();
    }
    this.host.requestUpdate();
  }

  handleDocumentMouseMove(event) {
    event.preventDefault();
    this.pointerX = event.clientX;
    this.pointerY = event.clientY;
    this.scheduleMouseMove(this.onMoveFrame);
  }

  handleEvent(event) {
    switch (event.type) {
      case 'keydown':
        this.handleKeyDown(event);
        break;
      case 'mousedown':
      case 'touchstart':
        this.handleDragStart(event);
        break;
      case 'touchmove':
        this.handleDocumentTouchMove(event);
        break;
      case 'touchend':
      case 'touchcancel':
      case 'mouseup':
        this.handleDocumentEnd(event);
        break;
      case 'mousemove':
        this.handleDocumentMouseMove(event);
        break;
      default:
    }
  }

  handleDocumentTouchMove(event) {
    const [touch] = event.touches;
    if (event.cancelable) {
      event.preventDefault();
    }
    if (touch) {
      this.pointerX = touch.clientX;
      this.pointerY = touch.clientY;
      this.scheduleMouseMove(this.onMoveFrame);
    }
  }

  handleDocumentEnd(event) {
    event.preventDefault();
    this.scheduleEnd(this.onEndFrame);
  }
}
