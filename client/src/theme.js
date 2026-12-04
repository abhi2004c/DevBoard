// Accent color choice, applied as data-accent on <html> and styled in styles.css.
export const ACCENTS = [
  ['indigo', 'Indigo', '#5b5bf0'],
  ['pink', 'Pink', '#e0457b'],
  ['violet', 'Violet', '#7c4dff'],
  ['blue', 'Blue', '#2563eb'],
  ['teal', 'Teal', '#0d9488'],
  ['green', 'Green', '#2f9e5b'],
  ['orange', 'Orange', '#ea580c'],
  ['red', 'Red', '#dc2626'],
];

export function loadAccent() {
  try {
    const a = localStorage.getItem('accent');
    return ACCENTS.some(([id]) => id === a) ? a : 'indigo';
  } catch {
    return 'indigo';
  }
}

export function applyAccent(accent) {
  document.documentElement.dataset.accent = accent;
  try { localStorage.setItem('accent', accent); } catch { /* storage unavailable: choice just won't persist */ }
}
