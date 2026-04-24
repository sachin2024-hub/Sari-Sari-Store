const ARCHIVE_STORAGE_KEY = 'sari_sari_archive_entries';

export function getArchiveEntries() {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to read archive entries:', error);
    return [];
  }
}

export function addArchiveEntry(entry) {
  try {
    const existing = getArchiveEntries();
    const nextEntries = [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        archivedAt: new Date().toISOString(),
        ...entry,
      },
      ...existing,
    ];

    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(nextEntries));
    return nextEntries;
  } catch (error) {
    console.error('Failed to add archive entry:', error);
    return getArchiveEntries();
  }
}

export function clearArchiveEntries() {
  localStorage.removeItem(ARCHIVE_STORAGE_KEY);
}

export function removeArchiveEntry(entryId) {
  const nextEntries = getArchiveEntries().filter((entry) => entry.id !== entryId);
  localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(nextEntries));
  return nextEntries;
}

export function removeArchiveEntries(entryIds = []) {
  const idSet = new Set(entryIds);
  const nextEntries = getArchiveEntries().filter((entry) => !idSet.has(entry.id));
  localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(nextEntries));
  return nextEntries;
}
