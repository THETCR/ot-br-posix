import {getTrustedHTML} from '../global/configuration';
import memoize from '../global/memoize';

function isCompatibilityMode(iconSrc) {
  const hasWidth = (/width=".+"/iu).test(iconSrc);
  const hasHeight = (/height=".+"/iu).test(iconSrc);
  return !hasWidth || !hasHeight;
}

// Parsed once per source; every icon renders its own clone.
const parseSVG = memoize(src => {
  const template = document.createElement('template');
  // innerHTML accepts TrustedHTML at runtime; the DOM typings only declare string.
  Reflect.set(template, 'innerHTML', getTrustedHTML(src));
  return template.content.firstElementChild;
});

/**
 * Builds the <svg class="glyph"> node for an SVG source string.
 */
export default function createIconSVG(src) {
  const svg = parseSVG(src)?.cloneNode(true);
  if (!(svg instanceof Element)) {
    return;
  }
  svg.classList.add('glyph');
  // The control around an icon carries the name: the picture itself says nothing to assistive technology
  svg.ariaHidden = 'true';
  svg.part.add('glyph');
  // Expose the classed layers of the SVG (such as secondary and tertiary) as parts.
  for (const layer of svg.querySelectorAll('[class]')) {
    layer.part.add(...layer.classList);
  }
  if (isCompatibilityMode(src)) {
    svg.classList.add('compatibilityMode');
  }
  return svg;
}
