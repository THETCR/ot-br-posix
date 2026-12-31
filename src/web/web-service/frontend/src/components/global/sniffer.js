import Sniffr from 'sniffr';

// sniffr is CommonJS with exports.default: depending on the bundler's interop the default import is the class
// or the exports object that holds it.
function isSniffrClass(value) {
  return typeof value === 'function';
}

const exported = Reflect.get(Sniffr, 'default');
const sniffrClass = isSniffrClass(exported)
  ? exported
  : Sniffr;

const sniffr = new sniffrClass();
sniffr.sniff();

export default sniffr;
