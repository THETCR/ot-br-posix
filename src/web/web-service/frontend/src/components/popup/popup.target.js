import {createContext} from '@lit/context';

/**
 * The container element popups inside measure their auto-positioning against (React: where they are portaled
 * to). Provided by `<ring-popup-target>` and the dialog; consumed by `<ring-popup>`.
 */
export const popupTargetContext = createContext(Symbol.for('ring-popup-target'));
