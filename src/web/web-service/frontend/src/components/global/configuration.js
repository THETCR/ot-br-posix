let globalConfiguration = {
  controlsHeight: 'M',
  popupsCssPositioning: true,
};

export function configure(config) {
  globalConfiguration = {
    controlsHeight: config.controlsHeight || globalConfiguration.controlsHeight,
    popupsCssPositioning: !!config.popupsCssPositioning || typeof config.popupsCssPositioning === 'boolean'
      ? config.popupsCssPositioning
      : globalConfiguration.popupsCssPositioning,
    trustedTypePolicy: !config.trustedTypePolicy
      ? globalConfiguration.trustedTypePolicy
      : config.trustedTypePolicy,
  };
}

export function getConfiguration() {
  return {...globalConfiguration};
}

export function getTrustedHTML(html) {
  return globalConfiguration.trustedTypePolicy?.createHTML(html) || html;
}
