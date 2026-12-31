import {getDocumentScrollLeft, getDocumentScrollTop, getRect, isMounted} from '../global/dom';

function getScrollingCoordinates(container) {
  if (container) {
    return {
      top: container.scrollTop,
      left: container.scrollLeft,
    };
  }

  return {
    top: getDocumentScrollTop(),
    left: getDocumentScrollLeft(),
  };
}

function getPositionStyles({popup, anchorRect, anchorLeft, anchorTop, offset}) {
  const popupWidth = popup.offsetWidth;
  const popupHeight = popup.offsetHeight;

  const anchorBottom = anchorTop + anchorRect.height;
  const anchorRight = anchorLeft + anchorRect.width;

  const popupLeft = anchorLeft - popupWidth;
  const popupTop = anchorTop - popupHeight;
  const popupRightToLeft = anchorRight - popupWidth;
  const popupHorizontalCenter = anchorLeft + anchorRect.width / 2 - popupWidth / 2;
  const popupVerticalCenter = anchorTop + anchorRect.height / 2 - popupHeight / 2;
  const popupBottomToTop = anchorBottom - popupHeight;

  return {
    BOTTOM_RIGHT: {left: anchorLeft, top: anchorBottom + offset},
    BOTTOM_LEFT: {left: popupRightToLeft, top: anchorBottom + offset},
    BOTTOM_CENTER: {left: popupHorizontalCenter, top: anchorBottom + offset},
    TOP_RIGHT: {left: anchorLeft, top: popupTop - offset},
    TOP_LEFT: {left: popupRightToLeft, top: popupTop - offset},
    TOP_CENTER: {left: popupHorizontalCenter, top: popupTop - offset},
    LEFT_BOTTOM: {left: popupLeft - offset, top: anchorTop},
    LEFT_TOP: {left: popupLeft - offset, top: popupBottomToTop},
    LEFT_CENTER: {left: popupLeft - offset, top: popupVerticalCenter},
    RIGHT_BOTTOM: {left: anchorRight + offset, top: anchorTop},
    RIGHT_TOP: {left: anchorRight + offset, top: popupBottomToTop},
    RIGHT_CENTER: {left: anchorRight + offset, top: popupVerticalCenter},
  };
}

function verticalOverflow(styles, scrollingCoordinates, attrs) {
  const containerHeight = attrs.container
    ? attrs.container.clientHeight
    : document.documentElement.clientHeight;
  const viewportMaxX = scrollingCoordinates.top + containerHeight - attrs.sidePadding;

  return Math.max(scrollingCoordinates.top + attrs.sidePadding - styles.top, 0) + Math.max(styles.top + attrs.popup.clientHeight - viewportMaxX, 0);
}

function horizontalOverflow(styles, scrollingCoordinates, attrs) {
  const containerWidth = attrs.container
    ? attrs.container.clientWidth
    : document.documentElement.clientWidth;
  const viewportMaxY = scrollingCoordinates.left + containerWidth - attrs.sidePadding;

  return Math.max(scrollingCoordinates.left + attrs.sidePadding - styles.left, 0) + Math.max(styles.left + attrs.popup.clientWidth - viewportMaxY, 0);
}

function handleTopOffScreen({
  sidePadding,
  styles,
  anchorRect,
  maxHeight,
  popupScrollHeight,
  direction,
  scroll,
}) {
  if (!(!!direction && ['TOP_LEFT', 'TOP_RIGHT', 'TOP_CENTER', 'RIGHT_TOP', 'LEFT_TOP'].includes(direction))) {
    return styles;
  }

  const attachingPointY = ['TOP_LEFT', 'TOP_CENTER', 'TOP_RIGHT'].includes(direction)
    ? anchorRect.top
    : anchorRect.bottom;

  const effectiveHeight = typeof maxHeight === 'number' && maxHeight
    ? Math.min(popupScrollHeight, maxHeight)
    : popupScrollHeight;

  if (attachingPointY - effectiveHeight <= sidePadding) {
    return {
      ...styles,
      top: sidePadding + scroll.top,
      maxHeight: attachingPointY - sidePadding + 1,
    };
  }

  return styles;
}

export function maxHeightForDirection(direction, anchorNode, containerNode) {
  const container = containerNode || document.documentElement;
  const domRect = anchorNode.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  const containerTop = domRect.top < 0
    ? containerRect.top
    : Math.max(containerRect.top, 0);
  const topMaxHeight = Math.max(domRect.top - containerTop, 0);
  const containerHeight = Math.max(
    containerRect.height,
    // XXX
    // If container is the document element
    // then we check client height too because we may have situation when
    // "height" from "getBoundingClientRect" less then "clientHeight".
    container === document.documentElement
      ? container.clientHeight
      : 0,
  );
  const bottomMaxHeight = Math.max(containerHeight - (topMaxHeight + domRect.height), 0);
  switch (direction) {
    case 'TOP_LEFT':
    case 'TOP_CENTER':
    case 'TOP_RIGHT':
      return topMaxHeight;
    case 'BOTTOM_LEFT':
    case 'BOTTOM_CENTER':
    case 'BOTTOM_RIGHT':
      return bottomMaxHeight;
    case 'LEFT_BOTTOM':
    case 'RIGHT_BOTTOM':
      return domRect.height + bottomMaxHeight;
    case 'LEFT_TOP':
    case 'RIGHT_TOP':
      return domRect.height + topMaxHeight;
    case 'RIGHT_CENTER':
    case 'LEFT_CENTER':
      return domRect.height / 2 + Math.min(bottomMaxHeight / 2, topMaxHeight / 2);
    default:
      return;
  }
}

export function calculateMinWidth(anchorWidth, minWidth) {
  if (minWidth === -1 || minWidth === 'target') {
    return anchorWidth;
  }
  if (typeof minWidth === 'number' && minWidth) {
    return anchorWidth < minWidth
      ? minWidth
      : anchorWidth;
  }
  return;
}

export default function position(attrs) {
  const {
    popup,
    anchor,
    container,
    directions,
    isAutoPositioningEnabled,
    sidePadding,
    top,
    left,
    offset,
    maxHeight,
    minWidth,
    autoCorrectTopOverflow = true,
  } = attrs;

  let styles = {
    top: 0,
    left: 0,
  };
  let chosenDirection = '';

  const containerRect = container
    ? getRect(container)
    : {top: 0, left: 0};
  const defaultAnchor = container || document.body;
  const anchorRect = getRect(isMounted(anchor)
    ? anchor
    : defaultAnchor);
  const scroll = getScrollingCoordinates(container);
  const [firstDirection = 'BOTTOM_RIGHT'] = directions;

  if (popup) {
    const overflowAttrs = {...attrs, popup};
    const directionsMatrix = getPositionStyles({popup, anchorRect, anchorLeft: anchorRect.left + scroll.left + left - containerRect.left, anchorTop: anchorRect.top + scroll.top + top - containerRect.top, offset});
    if (!isAutoPositioningEnabled || directions.length === 1) {
      styles = {...directionsMatrix[firstDirection]};
      chosenDirection = firstDirection;
    } else {
      const sortedByIncreasingOverflow = directions
        // Fall back to the first option
        .concat(firstDirection)
        .map(direction => ({styles: directionsMatrix[direction], direction}))
        .sort(({styles: stylesA}, {styles: stylesB}) => {
          return verticalOverflow(stylesA, scroll, overflowAttrs) + horizontalOverflow(stylesA, scroll, overflowAttrs) - (verticalOverflow(stylesB, scroll, overflowAttrs) + horizontalOverflow(stylesB, scroll, overflowAttrs));
        });
      const [best] = sortedByIncreasingOverflow;
      if (best) {
        styles = {...best.styles};
        chosenDirection = best.direction;
      }
    }

    // because of the anchor negative margin top and left also may become negative
    if (styles.left < 0) {
      styles.left = 0;
    }
    if (styles.top < 0) {
      styles.top = 0;
    }
  }

  if (maxHeight === -1 || maxHeight === 'screen') {
    // this feature works properly only when direction is BOTTOM_* or *_BOTTOM
    styles.maxHeight = window.innerHeight + scroll.top - styles.top - 16;
  } else if (typeof maxHeight === 'number' && maxHeight) {
    styles.maxHeight = maxHeight;
  }

  if (autoCorrectTopOverflow) {
    styles = handleTopOffScreen({
      sidePadding,
      styles,
      anchorRect,
      maxHeight,
      direction: chosenDirection,
      popupScrollHeight: popup?.scrollHeight || 0,
      scroll,
    });
  }

  const newMinWidth = calculateMinWidth(anchorRect.width, minWidth);
  if (typeof newMinWidth === 'number') {
    styles.minWidth = newMinWidth;
  }

  return {styles, direction: chosenDirection};
}
