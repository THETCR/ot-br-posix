/** The data of the generated avatar of a user without a picture (the FallbackAvatar component of Ring UI) */
export const colorPairs = [
  ['#A5E074', '#E8E093'],
  ['#6AD8A2', '#79E98F'],
  ['#7FBAF6', '#7BEBB2'],
  ['#6DDC8C', '#97FFFF'],
  ['#8EE5C0', '#A2B6FF'],
  ['#73B4F5', '#78F8DC'],
  ['#BA8EFF', '#78DFD6'],
  ['#63AFF5', '#60E2F5'],
  ['#A192F7', '#93B2F7'],
  ['#B989FF', '#60E2F5'],
  ['#CA7EF7', '#9BBAF8'],
  ['#A192F7', '#CF94F4'],
  ['#AB7EE1', '#D58AE3'],
  ['#BE82FF', '#FFA0FF'],
  ['#C57EF2', '#F2799E'],
  ['#BE82FF', '#F2CC83'],
  ['#E16C9D', '#EF8AE8'],
  ['#F29766', '#EF8AE8'],
  ['#F27AA9', '#EAF087'],
  ['#F27AA9', '#FBBB8C'],
  ['#FFAB66', '#FFEBA0'],
];

export const sizesSquare = {
  16: {
    radius: 4,
    text: {x: 7.5, y: 11},
    fontSize: '8px',
    textAnchor: 'middle',
  },
  20: {
    radius: 4,
    text: {x: 2, y: 10},
    fontSize: '9px',
    underscore: {x: 3, y: 16, width: 7, height: 1},
  },
  24: {
    radius: 4,
    text: {x: 2, y: 12},
    fontSize: '11px',
    underscore: {x: 3, y: 18.5, width: 9, height: 1.5},
  },
  28: {
    radius: 4,
    text: {x: 2, y: 14},
    fontSize: '13px',
    underscore: {x: 3, y: 22, width: 11, height: 2},
  },
  32: {
    radius: 4,
    text: {x: 3, y: 17},
    fontSize: '15px',
    letterSpacing: 1,
    underscore: {x: 4, y: 26, width: 12, height: 2},
  },
  40: {
    radius: 4,
    text: {x: 3, y: 21},
    fontSize: '19px',
    letterSpacing: 1,
    underscore: {x: 5, y: 32, width: 15, height: 2.5},
  },
  56: {
    radius: 4,
    text: {x: 4, y: 28},
    fontSize: '26px',
    letterSpacing: 1,
    underscore: {x: 7, y: 45, width: 21, height: 3.5},
  },
};

const roundText = {x: '50%', y: '54%'};

export const sizesRound = {
  16: {
    radius: 4,
    fontSize: '8px',
    text: roundText,
    textAnchor: 'middle',
    dominantBaseline: 'middle',
  },
  20: {
    radius: 4,
    fontSize: '9px',
    text: roundText,
    textAnchor: 'middle',
    dominantBaseline: 'middle',
  },
  24: {
    radius: 4,
    fontSize: '11px',
    text: roundText,
    textAnchor: 'middle',
    dominantBaseline: 'middle',
  },
  28: {
    radius: 4,
    fontSize: '13px',
    text: roundText,
    textAnchor: 'middle',
    dominantBaseline: 'middle',
  },
  32: {
    radius: 4,
    fontSize: '15px',
    text: roundText,
    textAnchor: 'middle',
    dominantBaseline: 'middle',
    letterSpacing: 1,
  },
  40: {
    radius: 4,
    fontSize: '19px',
    letterSpacing: 1,
    text: roundText,
    textAnchor: 'middle',
    dominantBaseline: 'middle',
  },
  56: {
    radius: 4,
    fontSize: '26px',
    letterSpacing: 1,
    text: roundText,
    textAnchor: 'middle',
    dominantBaseline: 'middle',
  },
};

function initial(word) {
  return (word?.[0] || '').toUpperCase();
}

export function extractLetters(name) {
  const [first, second] = name
    .split(/[\s._]+/u)
    .filter(word => !!word)
    .map(word => Array.from(word));
  if (second) {
    return initial(first) + initial(second);
  }
  if (first) {
    if (first.length >= 2) {
      return first.slice(0, 2).join('')
        .toUpperCase();
    }
    return `${initial(first)}X`;
  }
  return 'XX';
}

// https://gist.github.com/hyamamoto/fd435505d29ebfa3d9716fd2be8d42f0#gistcomment-2775538
export function hashCode(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(31, h) + s.charCodeAt(i) | 0;
  }

  return h;
}
