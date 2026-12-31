import {getRect} from '../global/dom';

/**
 * The selection range. With the target in a shadow root, window.getSelection() rescopes its nodes to the
 * shadow host, so the range is read with getComposedRanges.
 */
function getSelectionRange(target) {
  const selection = window.getSelection();
  if (!selection || !selection.rangeCount) {
    return;
  }
  const root = target.getRootNode();
  const [composed] = selection.getComposedRanges({
    shadowRoots: root instanceof ShadowRoot
      ? [root]
      : [],
  });
  if (!composed) {
    return;
  }
  const range = document.createRange();
  range.setStart(composed.startContainer, composed.startOffset);
  range.setEnd(composed.endContainer, composed.endOffset);
  return range;
}

function textLength(node) {
  return node?.textContent?.length || 0;
}

/**
 * @name Caret
 */

export default class Caret {
  // Line endings RegExp
  static returnRE = /\r/gu;

  constructor(target) {
    this.target = target;
  }

  /**
   * Line endings normalizer
   * Borrowed from jQuery
   * @see https://github.com/jquery/jquery/blob/master/src/attributes/val.js
   * @param value {*}
   * @return {*}
   */
  static normalizeNewlines(value) {
    return typeof value === 'string'
      ? value.replace(this.returnRE, '')
      : value;
  }

  isContentEditable() {
    return this.target.contentEditable === 'true';
  }

  /**
   * Set focus on target if possible
   */
  focus() {
    // Compare with the focused element of the target's own tree (document or shadow root)
    const root = this.target.getRootNode();
    const active = root instanceof ShadowRoot
      ? root.activeElement
      : document.activeElement;
    if (active !== this.target) {
      this.target.focus();
    }
  }

  /**
   * Get absolute caret position index
   * @return {number}
   */
  getAbsolutePosition(node) {
    let curNode = node;
    let curPos = 0;
    while (curNode && curNode !== this.target) {
      while (curNode.previousSibling) {
        curPos += textLength(curNode.previousSibling);
        curNode = curNode.previousSibling;
      }
      curNode = curNode.parentNode;
    }
    return curPos;
  }

  /**
   * Get caret position index
   * @param {Object} [params]
   * @param {boolean} params.avoidFocus
   * @return {number}
   */
  getPosition(params = {}) {
    if (this.isContentEditable()) {
      if (!params.avoidFocus) {
        this.focus();
      }

      const range1 = getSelectionRange(this.target);

      if (!range1) {
        return 0;
      }

      const range2 = range1.cloneRange();

      range2.selectNodeContents(this.target);
      range2.setEnd(range1.endContainer, range1.endOffset);
      const curNode = range1.startContainer;
      if (this.target === curNode) {
        return !range1.startOffset || typeof curNode.textContent !== 'string'
          ? 0
          : curNode.textContent.length;
      }
      if (!this.target.contains(curNode)) {
        return -1;
      }
      const curPos = this.getAbsolutePosition(curNode);
      if (range1.startContainer === range1.endContainer) {
        if (range1.startOffset === range1.endOffset) {
          return curPos + range1.startOffset;
        }
        return {
          startOffset: curPos + range1.startOffset,
          endOffset: curPos + range1.endOffset,
          position: range2.toString().length,
        };
      }
      return {startOffset: curPos + range1.startOffset, endOffset: this.getAbsolutePosition(range1.endContainer) + range1.endOffset, position: range2.toString().length};
    }

    return this.getSelectionStart();
  }

  /**
   * Get relative position of query
   * @param  {Node} curNode
   * @param {number} position
   * @return {{_correctedPosition: number, _curNode: Node}}
   */
  getRelativePosition(curNode, position) {
    let curPos = 0;
    let node = curNode;
    if (!node) {
      return {curNode: this.target, correctedPosition: position};
    }
    if (!position) {
      while (node.nodeType !== Node.TEXT_NODE && node.firstChild) {
        node = node.firstChild;
      }
      return {curNode: node, correctedPosition: position};
    }
    let i = -1;
    while (curPos < position && node.nodeType !== Node.TEXT_NODE) {
      i++;
      const child = node.childNodes[i];
      if (!child) {
        break;
      }
      curPos += textLength(child);
      if (curPos >= position) {
        node = child;
        curPos -= textLength(node);
        i = -1;
      }
    }
    return {curNode: node, correctedPosition: position - curPos};
  }

  /**
   * Set caret position index
   * @param  {number} position
   * @return {number}
   */
  setPosition(position) {
    const isContentEditable = this.isContentEditable();
    let correctedPosition;
    let curNode = this.target.childNodes[0];
    if (typeof position === 'object' || typeof position === 'number') {
      if (typeof position === 'object') {
        const range = new Range();
        const start = this.getRelativePosition(curNode, position.startOffset);
        range.setStart(start.curNode, start.correctedPosition);
        const end = this.getRelativePosition(curNode, position.endOffset);
        range.setEnd(end.curNode, end.correctedPosition);
        correctedPosition = range;
      } else if (position === -1) {
        const value = isContentEditable
          ? this.target.textContent
          : 'value' in this.target
            ? Caret.normalizeNewlines(this.target.value)
            : '';
        correctedPosition = value?.length || 0;
      } else {
        ({curNode, correctedPosition} = this.getRelativePosition(curNode, position));
      }
    }

    if (isContentEditable) {
      this.focus();

      const node = curNode || this.target;
      if (correctedPosition instanceof Range) {
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(correctedPosition);
      } else if (correctedPosition <= (node instanceof Text
        ? node.length
        : node.childNodes.length)) {
        // A position past the end of the node cannot be selected
        window.getSelection()?.collapse(node, correctedPosition);
      }
    } else if ('setSelectionRange' in this.target && typeof correctedPosition === 'number') {
      this.target.setSelectionRange(correctedPosition, correctedPosition);
    }

    return correctedPosition;
  }

  /**
   * Get caret position in pixels
   * @return {number}
   */
  getOffset() {
    let offset = 0;
    const range = getSelectionRange(this.target);

    // There is no character before the start of the container
    if (range && range.startOffset < 1) {
      return offset;
    }
    range?.setStart(range.startContainer, range.startOffset - 1);

    if (range && range.endOffset && range.toString()) {
      offset = getRect(range).right
        - getRect(this.target).left
        - (range.startContainer instanceof HTMLElement
          ? range.startContainer.offsetLeft
          : 0);
    }

    return offset;
  }

  getSelectionStart() {
    const {selectionStart} = this.target;
    return typeof selectionStart !== 'number' || !selectionStart
      ? -1
      : selectionStart;
  }
}
