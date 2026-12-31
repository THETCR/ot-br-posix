import {css} from 'lit';

// global.css, as declaration fragments: a rule that `composes:` one of these classes interpolates the fragment
// at the top of its own declarations (composes: font from '../global/global.css' -> ${font}).

export const clearfix = css`
  &::after {
    display: block;
    clear: both;

    content: '';
  }
`;

export const font = css`
  font-family: var(--ring-font-family);
  font-size: var(--ring-font-size);
  line-height: var(--ring-line-height);
`;

export const fontLower = css`
  ${font}

  line-height: var(--ring-line-height-lower);
`;

export const fontSmaller = css`
  ${fontLower}

  font-size: var(--ring-font-size-smaller);
`;

export const fontSmallerLower = css`
  ${fontSmaller}

  line-height: var(--ring-line-height-lowest);
`;

export const fontLargerLower = css`
  ${fontLower}

  font-size: var(--ring-font-size-larger);
`;

export const fontLarger = css`
  ${fontLargerLower}

  line-height: var(--ring-line-height-taller);
`;

/* To be used at large sizes */
/* As close as possible to Helvetica Neue Thin (to replace Gotham) */
export const thinFont = css`
  font-family: 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: var(--ring-font-size);
  font-weight: 100; /* Renders Helvetica Neue UltraLight on OS X  */
`;

export const monospaceFont = css`
  font-family: var(--ring-font-family-monospace);
  font-size: var(--ring-font-size-smaller);
`;

export const ellipsis = css`
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
`;

export const resetButton = css`
  overflow: visible;

  padding: 0;

  text-align: left;

  color: inherit;
  border: 0;

  background-color: transparent;

  font: inherit;

  &::-moz-focus-inner {
    padding: 0;

    border: 0;
  }
`;

/* Media queries (@value in global.css): use as @media ${smallScreenMedia} { ... } */
export const extraSmallScreenMedia = css`(max-width: calc(640px - 1px))`;
export const smallScreenMedia = css`(min-width: 640px) and (max-width: calc(960px - 1px))`;
export const middleScreenMedia = css`(min-width: 960px) and (max-width: calc(1200px - 1px))`;
export const largeScreenMedia = css`(min-width: 1200px)`;
