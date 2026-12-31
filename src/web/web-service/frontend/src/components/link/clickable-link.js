// Cmd/Ctrl/Shift/Alt + Click should trigger default browser behaviour. Same applies to non-left clicks
export function isPlainLeftClick(event) {
  return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

/**
 * The click handling of ClickableLink, for the elements that render a link: dispatches `conditional-click`
 * (detail.isPlainLeft tells whether it was a plain left click) and, for a plain left click, a cancelable
 * `plain-left-click` from `host`. Cancelling `plain-left-click` prevents the navigation, so a client-side
 * router can handle the click.
 */
export function handleLinkClick(host, event) {
  const isPlainLeft = isPlainLeftClick(event);
  host.dispatchEvent(new CustomEvent('conditional-click', {detail: {isPlainLeft, originalEvent: event}, bubbles: true, composed: true}));
  if (isPlainLeft) {
    if (!host.dispatchEvent(new CustomEvent('plain-left-click', {detail: event, bubbles: true, composed: true, cancelable: true}))) {
      event.preventDefault();
    }
  }
}
