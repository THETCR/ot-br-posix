import {getRect} from '../global/dom';
import {calculateMinWidth} from './position';

const positionAreas = {
  BOTTOM_RIGHT: ['block-end span-inline-end', '--bottom-right'],
  BOTTOM_LEFT: ['block-end span-inline-start', '--bottom-left'],
  BOTTOM_CENTER: ['block-end center', '--bottom-center'],

  TOP_CENTER: ['block-start center', '--top-center'],
  TOP_RIGHT: ['block-start span-inline-end', '--top-right'],
  TOP_LEFT: ['block-start span-inline-start', '--top-left'],

  RIGHT_CENTER: ['center inline-end', '--right-center'],
  RIGHT_TOP: ['span-block-start inline-end', '--right-top'],
  RIGHT_BOTTOM: ['span-block-end inline-end', '--right-bottom'],

  LEFT_CENTER: ['center inline-start', '--left-center'],
  LEFT_TOP: ['span-block-start inline-start', '--left-top'],
  LEFT_BOTTOM: ['span-block-end inline-start', '--left-bottom'],
};

export function getPositionArea(direction) {
  return positionAreas[direction];
}

function getPositionFallbacks(directions) {
  return directions
    .slice(1)
    .map(direction => getPositionArea(direction)[1])
    .join(', ');
}

/**
 * The inline styles that place a popup next to its anchor with CSS anchor positioning (setCSSAnchorPositioning in
 * React). The popup is shown with `showPopover({source: anchor})`, which makes the anchor its implicit anchor
 * element, so no `anchor-name`/`position-anchor` is needed and the anchor may be in another shadow root.
 */
export function getCSSAnchorPositioningStyles({
  anchor,
  minWidth,
  top = 0,
  left = 0,
  directions,
  offset = 0,
  maxHeight,
}) {
  const style = {};

  const calculatedMinWidth = calculateMinWidth(getRect(anchor).width, minWidth);
  if (typeof calculatedMinWidth === 'number') {
    style['min-width'] = `${calculatedMinWidth}px`;
  }
  if (top || left) {
    const transforms = [];
    if (top) {
      transforms.push(`translateY(${top}px)`);
    }
    if (left) {
      transforms.push(`translateX(${left}px)`);
    }
    style.transform = transforms.join(' ');
  }

  // When all directions are BOTTOM, the `max-height: 100%` from CSS should stay applied so popup doesn't overflow the anchor RG-2754
  const shouldAutoShrink = directions.every(direction => direction.startsWith('BOTTOM'));
  if (!shouldAutoShrink) {
    if (maxHeight === 'screen' || maxHeight === -1) {
      style['max-height'] = 'calc(100vh - 32px)';
    } else if (typeof maxHeight === 'number' && maxHeight > 0) {
      style['max-height'] = `min(calc(100vh - 32px), ${maxHeight}px)`;
    } else {
      style['max-height'] = 'none';
    }
  }

  const [firstDirection = 'BOTTOM_RIGHT'] = directions;
  const initialPosition = getPositionArea(firstDirection);
  style['position-area'] = initialPosition[0];
  if (offset) {
    style['--ring-popup-offset'] = `${offset}px`;
    style.margin = initialPosition[1].startsWith('--bottom') || initialPosition[1].startsWith('--top')
      ? `${offset}px 0`
      : `0 ${offset}px`;
  }

  // Add fallbacks for better positioning if there are multiple directions
  const fallbacks = getPositionFallbacks(directions);
  if (fallbacks) {
    style['position-try-fallbacks'] = fallbacks;
  }

  return style;
}
