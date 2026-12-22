// Места, избранное и кэш в localStorage. При переполнении жертвуем кэшем, не настройками.
const PREFIX = 'bus:';

export function load(key, fallback = null) {
  try { return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback; } catch { return fallback; }
}

export function save(key, value) {
  const text = JSON.stringify(value);
  try { localStorage.setItem(PREFIX + key, text); } catch {
    Object.keys(localStorage).filter(k => k.startsWith(PREFIX + 'day:')).forEach(k => localStorage.removeItem(k));
    try { localStorage.setItem(PREFIX + key, text); } catch { /* места нет: работаем без кэша */ }
  }
}
