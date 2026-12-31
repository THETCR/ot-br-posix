const states = globalThis[Symbol.for('buku-states')] ||= {};

/**
 * The state of a module, one object for the whole page. A live update loads the module again; the new version then
 * gets the state of the old one, and the initial value of what that one did not have.
 */
export function keep(name, initial) {
  states[name] = Object.assign(states[name] || {}, {...initial, ...states[name]});
  return states[name];
}
