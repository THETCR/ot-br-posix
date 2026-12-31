// react-dom getEventKey function extracted

const normalizeKey = new Map([
  ['Esc', 'Escape'],
  ['Spacebar', ' '],
  ['Left', 'ArrowLeft'],
  ['Up', 'ArrowUp'],
  ['Right', 'ArrowRight'],
  ['Down', 'ArrowDown'],
  ['Del', 'Delete'],
  ['Win', 'OS'],
  ['Menu', 'ContextMenu'],
  ['Apps', 'ContextMenu'],
  ['Scroll', 'ScrollLock'],
  ['MozPrintableKey', 'Unidentified'],
]);

// The keyCode/charCode fallbacks of react-dom are not ported: every supported browser implements `key`, and
// keyCode/charCode are deprecated.
export default function getEventKey(nativeEvent) {
  // Normalize inconsistent values reported by browsers due to
  // implementations of a working draft specification.
  return normalizeKey.get(nativeEvent.key) || nativeEvent.key;
}
