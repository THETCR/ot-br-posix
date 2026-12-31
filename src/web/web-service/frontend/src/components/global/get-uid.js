const idCounters = new Map();

function generateSalt() {
  return (Date.now() * Math.random()).toString(36).substring(0, 4);
}

const salt = generateSalt();

export default function getUID(name) {
  if (!name) {
    throw Error('Argument "name" is required in getUID()');
  }

  const id = idCounters.get(name) || 0;
  idCounters.set(name, id + 1);

  return `${name}${id}-${salt}`;
}
