import {css} from 'lit';

// dialog.css. The dialog is a <dialog> in the top layer: its UA styles are reset first. The island, header,
// content and panel are other components: `.content .panel` and the like become ::slotted() rules and
// custom properties. `.documentWithoutScroll` is applied to <html> as inline styles (dialog-body-scroll-preventer).
export const styles = css`
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  /* UA styles of <dialog> (a portaled div in React) */
  .container {
    width: auto;
    max-width: none;
    height: auto;
    max-height: none;
    margin: 0;

    color: inherit;
    border: 0;
  }

  .container:not([open]) {
    display: none;
  }

  .container::backdrop {
    background: none;
  }

  .container {
    position: fixed;
    z-index: var(--ring-overlay-z-index);
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;

    display: flex;
    overflow: auto;
    align-items: center;
    justify-content: center;

    padding: calc(var(--ring-unit) * 4) var(--ring-unit);
  }

  /* The tab trap is the container in React (in a native dialog, it only focuses) */
  dialog > ring-tab-trap {
    display: contents;
  }

  .nativeDialog {
    overflow: visible;

    padding: 0;

    border: 0;
    background: transparent;
  }

  .container,
  .nativeDialog::backdrop {
    background-color: rgba(var(--ring-dialog-overlay-components), var(--ring-dialog-overlay-opacity));
  }

  .innerContainer {
    display: flex;
    flex-direction: column;

    max-height: 100%;
  }

  .content {
    position: relative;

    width: calc(var(--ring-unit) * 58);
    min-height: calc(var(--ring-unit) * 15);
    margin: auto;

    cursor: default;
    overflow-wrap: break-word;
  }

  /* .content .scrollableWrapper */
  ::slotted(ring-island-content) {
    --ring-island-scrollable-wrapper-padding: calc(var(--ring-unit) * 2) calc(var(--ring-unit) * 4) var(--ring-unit);
  }

  /* .content .panel */
  ::slotted(ring-panel) {
    margin-top: 0;
    padding: calc(var(--ring-unit) * 2) calc(var(--ring-unit) * 4) calc(var(--ring-unit) * 4);

    border-top: 0;

    background-color: transparent;
  }

  .contentCloseButtonOutside {
    max-width: calc(100dvw - var(--ring-unit) * 8);
  }

  .contentCloseButtonInside {
    max-width: calc(100dvw - var(--ring-unit) * 4);
  }

  .content.content {
    box-shadow: var(--ring-dialog-shadow);
  }

  .clickableOverlay {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;

    cursor: pointer;
  }

  /* .closeIconOutside: the icon is the button's icon part */
  .closeButtonOutside::part(icon) {
    color: var(--ring-icon-hover-color);
  }

  .clickableOverlay:hover + * .closeButton::part(icon) {
    color: var(--ring-link-hover-color);
  }

  .closeButton:hover::part(icon) {
    color: var(--ring-link-hover-color);
  }

  .closeButton.closeButton {
    position: absolute;
  }

  .closeButton::part(button) {
    display: block;

    line-height: calc(var(--ring-unit) * 2);
  }

  .closeButtonOutside {
    top: var(--ring-unit);
    right: calc(var(--ring-unit) * -3);
  }

  .closeButtonInside {
    top: calc(var(--ring-unit) * 2);
    right: calc(var(--ring-unit) * 2);
  }

  .popupTarget {
    position: fixed;
    z-index: var(--ring-overlay-z-index);
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;

    pointer-events: none;
  }

  /* .innerContainer .header */
  ::slotted(ring-island-header) {
    padding-top: calc(var(--ring-unit) * 4);

    font-size: 24px;
    line-height: 28px;
  }

  .dense ::slotted(ring-island-header) {
    padding-top: calc(var(--ring-unit) * 2);
  }

  .dense ::slotted(ring-panel) {
    padding-bottom: calc(var(--ring-unit) * 2);
  }

  /* Not in Ring UI: the drawer presentation */
  /* clip, not hidden: the focus on open would scroll a hidden container to the drawer that still slides in */
  :host([drawer]) .container {
    overflow: clip;
    align-items: stretch;
    justify-content: flex-start;

    padding: 0;
  }

  :host([drawer='end']) .container {
    justify-content: flex-end;
  }

  :host([drawer]) .innerContainer {
    height: 100%;
  }

  :host([drawer]) .content {
    overflow-y: auto;
    overscroll-behavior: contain;

    box-sizing: border-box;
    width: calc(var(--ring-unit) * 40);
    max-width: calc(100dvw - var(--ring-unit) * 6);
    height: 100%;
    margin: 0;
    padding-bottom: env(safe-area-inset-bottom);

    border-radius: 0;
  }

  /* Plain content keeps its height and the drawer scrolls; an island content scrolls by itself */
  :host([drawer]) ::slotted(:not(ring-island-content)) {
    flex-shrink: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    :host([drawer]) .content {
      animation: drawer-in 150ms ease-out;
    }

    :host([drawer='end']) .content {
      --ring-dialog-drawer-from: 100%;
    }
  }

  @keyframes drawer-in {
    from {
      transform: translateX(var(--ring-dialog-drawer-from, -100%));
    }
  }

  /* Not in Ring UI: where a finger points a target is at least 44px. The margin keeps the icon in its place */
  @media (pointer: coarse) {
    .closeButton::part(button) {
      margin: -14px;
      padding: 14px;
    }
  }
`;
