export default function memoize(fn) {
  // The values are boxed, so that a cached falsy result is found too
  const primitiveCache = new Map();
  const objectCache = new WeakMap();
  return function memoized(arg) {
    const cached = arg instanceof Object
      ? objectCache.get(arg)
      : primitiveCache.get(arg);
    if (cached) {
      return cached.value;
    }

    const value = fn(arg);
    if (arg instanceof Object) {
      objectCache.set(arg, {value});
    } else {
      primitiveCache.set(arg, {value});
    }
    return value;
  };
}
