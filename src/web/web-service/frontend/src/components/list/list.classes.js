/** The classes of an item: `className` may hold several space-separated classes */
export function classNameInfo(className) {
  return Object.fromEntries((className || '').split(/\s+/u)
    .filter(name => !!name)
    .map(name => [name, true]));
}
