/** Whether a property holds more than the empty default of its type: `{}`, `[]` or `''` */
export default function hasContent(value) {
  return Boolean(value) && (typeof value !== 'object' || !!Object.keys(value).length);
}
