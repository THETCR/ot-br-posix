/** https://github.com/bevacqua/fuzzysearch + highlighting with Markdown */

export default function fuzzyHighlight(needle, haystack, caseSensitive = false) {
  const ndl = caseSensitive
    ? needle
    : needle.toLowerCase();
  const hstck = caseSensitive
    ? haystack
    : haystack.toLowerCase();
  const result = (matched, matches = []) => {
    let highlight = haystack;
    if (matches.length) {
      highlight = '';
      let prevTo = 0;
      for (const match of matches) {
        highlight += `${haystack.slice(prevTo, match.from)}**${haystack.slice(match.from, match.to)}**`;
        prevTo = match.to;
      }
      highlight += haystack.slice(prevTo);
    }
    return {matched, matches, highlight};
  };
  const hlen = hstck.length;
  const nlen = ndl.length;
  if (nlen > hlen) {
    return result(false);
  }
  if (nlen === hlen) {
    const matched = ndl === hstck;
    return result(matched, matched
      ? [{from: 0, to: haystack.length}]
      : []);
  }
  let on = false;
  let j = 0;
  const matches = [];
  let from = 0;
  for (const nch of ndl) {
    let found = false;
    while (j < hlen && !found) {
      const hch = hstck.charAt(j);
      found = hch === nch;
      // Don't turn highlight on for space characters
      const nextOn = found && (/\S/u).test(hch);
      if (nextOn && !on) {
        from = j;
      } else if (!nextOn && on) {
        matches.push({from, to: j});
      }
      j++;
      on = nextOn;
    }
    if (!found) {
      return result(false);
    }
  }
  if (on) {
    matches.push({from, to: j});
  }
  return result(true, matches);
}
