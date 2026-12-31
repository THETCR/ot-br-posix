import {keep} from '../global/keep';
import defaultMessages from './messages.json';

// A live update keeps the messages
const state = keep('i18n', {messages: defaultMessages});
const warned = new Set();

function warnMissedKeyOnce(key) {
  if (warned.has(key)) {
    return;
  }

  warned.add(key);
  console.warn(`Missing localisation for key "${key}"`);
}

export function setTranslations(newMessages) {
  state.messages = newMessages;
}

export function getTranslations() {
  return state.messages;
}

export function getTranslationsWithFallback() {
  return {...defaultMessages, ...state.messages};
}

export function translate(key) {
  if (!(key in state.messages)) {
    warnMissedKeyOnce(key);
  }
  return state.messages[key] || defaultMessages[key];
}
