import {ContextConsumer, ContextProvider, createContext} from '@lit/context';

/** The value starts out missing, until a descendant updates it */
export default function createStatefulContext(name) {
  const valueContext = createContext(Symbol.for(`${name}Value`));
  const updateContext = createContext(Symbol.for(`${name}Update`));

  return {
    valueContext,
    updateContext,
    provide: host => {
      const valueProvider = new ContextProvider(host, {context: valueContext});
      // useState of the Provider: the providing element re-renders when the value changes
      const update = value => {
        if (!Object.is(valueProvider.value, value)) {
          valueProvider.setValue(value);
          host.requestUpdate();
        }
      };
      const updateProvider = new ContextProvider(host, {context: updateContext, initialValue: update});
      return {
        get value() {
          return valueProvider.value;
        },
        get update() {
          return updateProvider.value;
        },
      };
    },
    useUpdate: host => {
      const consumer = new ContextConsumer(host, {context: updateContext, subscribe: true});
      let prev;
      return (value, skipUpdate) => {
        const update = consumer.value;
        if (skipUpdate || !update) {
          return;
        }
        // useEffect dependencies: update only when the value or the update function changed
        if (prev && Object.is(prev.value, value) && prev.update === update) {
          return;
        }
        prev = {value, update};
        update(value);
      };
    },
  };
}
