export function toPercent(value, min, max) {
  return (value - min) * 100 / (max - min);
}

function toValue(percent, min, max) {
  return (max - min) * percent + min;
}

function roundToStep(value, step, min) {
  return Math.round((value - min) / step) * step + min;
}

export function calculateValue(element, x, {min, max, step}) {
  if (!element) {
    return;
  }
  const {width, left} = element.getBoundingClientRect();
  const value = toValue((x - left) / width, min, max);
  const precision = step.toString().split('.')[1]?.length;
  return Number(roundToStep(value, step, min).toFixed(precision));
}

export function validateValue(value, min, max) {
  if (value <= min) {
    return min;
  }
  if (value >= max) {
    return max;
  }
  return value;
}

/** Whether the first value of a range is above the second, so the two must swap. */
export function isReversed(values) {
  const first = values[0];
  const second = values[1];
  return typeof first === 'number' && typeof second === 'number' && first > second;
}

export function toRange(value, min, max) {
  const nextValues = value.slice(0, 2).map(val => validateValue(val, min, max));
  if (isReversed(nextValues)) {
    nextValues.reverse();
  }
  return nextValues;
}

export function adjustValues(
  values,
  {element, index, x},
  bounds,
) {
  const {min, max} = bounds;
  const nextValue = calculateValue(element, x, bounds);
  const nextValues = [...values];
  if (typeof nextValue === 'number' && !isNaN(nextValue)) {
    nextValues[index] = validateValue(nextValue, min, max);
  }
  return nextValues;
}

export function calculateMarks(min, max, step) {
  return Array.from({length: Math.floor((max - min) / step) + 1}, (_, index) => ({value: validateValue(min + step * index, min, max)}));
}
