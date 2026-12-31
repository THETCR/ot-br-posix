import {css} from 'lit';

// banner.css. The .banner root is the host; its mode classes are the reflected `mode` attribute.
export const styles = css`
  :host {
    display: flex;
    align-items: flex-start;

    padding: calc(var(--ring-unit) * 1.5);

    color: var(--ring-text-color);
    border: 1px solid var(--ring-borders-color);

    border-radius: var(--ring-border-radius-large);

    line-height: var(--ring-line-height);
    gap: var(--ring-unit);
  }

  :host([hidden]) {
    display: none;
  }

  :host([is-inline]) {
    border-right: 0;
    border-left: 0;
    border-radius: 0;
  }

  :host([mode='info']) {
    border-color: var(--ring-border-hover-color);
    background-color: var(--ring-main-container-light-color);

    .icon {
      color: var(--ring-main-color);
    }
  }

  :host([mode='error']) {
    border-color: var(--ring-error-border-color);
    background-color: var(--ring-error-container-light-color);

    .icon {
      color: var(--ring-icon-error-color);
    }
  }

  :host([mode='success']) {
    border-color: var(--ring-success-border-color);
    background-color: var(--ring-success-container-light-color);

    .icon {
      color: var(--ring-icon-success-color);
    }
  }

  :host([mode='warning']) {
    border-color: var(--ring-warning-border-color);
    background-color: var(--ring-warning-container-light-color);

    .icon {
      color: var(--ring-icon-warning-color);
    }
  }

  :host([mode='purple']) {
    border-color: var(--ring-purple-border-color);
    background-color: var(--ring-purple-container-light-color);

    .icon {
      color: var(--ring-main-purple-color);
    }
  }

  :host([mode='grey']) {
    border-color: var(--ring-borders-color);
    background-color: var(--ring-grey-container-light-color);

    .icon {
      color: var(--ring-secondary-color);
    }
  }

  .title {
    margin-bottom: calc(var(--ring-unit) / 2);

    font-weight: var(--ring-font-weight-bold);
  }

  .content {
    flex: 1;

    min-width: 0;
  }

  .description {
    ::slotted(p) {
      margin: var(--ring-unit) 0;
    }

    ::slotted(p:first-child) {
      margin-top: 0;
    }

    ::slotted(p:last-child) {
      margin-bottom: 0;
    }
  }

  .closeButtonWrapper {
    margin-left: auto;
  }

  /* banner.css loads after link.css in React: .closeButton beats .link, but not .link:hover */
  .closeButton::part(link) {
    color: var(--ring-text-color);
  }

  .closeButton::part(link):hover {
    color: var(--ring-link-hover-color);
  }
`;
