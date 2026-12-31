import noop from './noop';

export default function scheduleRAF(trailingCall = false) {
  let scheduledCb = noop;
  let raf = 0;
  let trailingCallScheduled = false;

  function frame() {
    scheduledCb();
    if (trailingCallScheduled) {
      trailingCallScheduled = false;
      raf = window.requestAnimationFrame(frame);
    } else {
      raf = 0;
      scheduledCb = noop;
    }
  }

  return function schedule(cb) {
    scheduledCb = cb;
    // requestAnimationFrame ids start at 1, so NO_FRAME also covers a stub returning 0.
    if (!raf) {
      raf = window.requestAnimationFrame(frame);
    } else if (trailingCall) {
      trailingCallScheduled = true;
    }
  };
}
