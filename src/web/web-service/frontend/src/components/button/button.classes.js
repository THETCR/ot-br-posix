function hasGlyph(glyph) {
  return typeof glyph === 'string' && !!glyph;
}

/** The classes of the <button>/<a> of Button, for classMap. */
export function getButtonClasses({
  active,
  disabled,
  loader,
  primary,
  success,
  error,
  secondary,
  ghost,
  transparent,
  short,
  inline,
  danger,
  delayed,
  icon,
  iconRight,
  height,
  hasChildren,
}) {
  const iconOnly = (hasGlyph(icon) || hasGlyph(iconRight)) && !hasChildren;

  return {
    button: true,
    heightS: height === 'S',
    heightM: height === 'M',
    heightL: height === 'L',
    inline,
    block: !inline,
    active,
    danger,
    delayed,
    withNormalIcon: iconOnly && inline && !active && !danger && !primary && !disabled,
    loader,
    primaryBlock: primary && !inline,
    success,
    error,
    secondary,
    ghost,
    transparent: transparent && !inline && !primary && !success && !error && !secondary && !ghost,
    short,
    disabled,
    iconOnly,
  };
}
