const STORAGE_KEY = "mizan-transition-save-v1";

export function saveGame(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadGame() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error("Invalid save file", error);
    return null;
  }
}

export function clearSave() {
  localStorage.removeItem(STORAGE_KEY);
}
