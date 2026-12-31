import {css} from 'lit';

// chevron-button.css: .chevronButton styles the <button> of the ring-button, .chevronIcon its icon (iconClassName)
export const styles = css`
  .chevronButton::part(button) {
    padding: 0 2px;

    transition: none;

    color: inherit;
  }

  .chevronButton::part(icon) {
    transition: none;

    color: inherit;
  }
`;
