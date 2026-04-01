import { SUPPORTED_LANGUAGES } from './appStrings.js';

const PREF_PREFIX = 'sarisari_language_pref_';

function getUserKey(user) {
  if (user?.id) return String(user.id);
  if (user?.email) return String(user.email);
  return 'guest';
}

export function getLanguagePref(user, fallback = 'English') {
  try {
    const key = `${PREF_PREFIX}${getUserKey(user)}`;
    const value = localStorage.getItem(key);
    if (value && SUPPORTED_LANGUAGES.includes(value)) {
      return value;
    }
  } catch (error) {
    console.warn('Failed reading language preference:', error);
  }
  return fallback;
}

export function setLanguagePref(user, language) {
  if (!SUPPORTED_LANGUAGES.includes(language)) return;
  try {
    const key = `${PREF_PREFIX}${getUserKey(user)}`;
    localStorage.setItem(key, language);
  } catch (error) {
    console.warn('Failed saving language preference:', error);
  }
}

