import {createContext} from '@lit/context';

export const collapseContext = createContext(Symbol.for('ring-collapse'));

/** The value without a <ring-collapse> provider (the React context default) */
export const defaultCollapseContext = {
  collapsed: true,
  duration: 200,
  isAnimationEnabled: true,
  keepMounted: false,
  id: '',
};

export default collapseContext;
