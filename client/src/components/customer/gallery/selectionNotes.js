// Only selected IDs are sent. Empty requests are omitted; text stays plain text.
export const notesFor = (ids, notes = {}) =>
  Object.fromEntries(
    ids
      .filter((id) => typeof notes[id] === 'string' && notes[id].trim())
      .map((id) => [id, notes[id].trim()]),
  );

export const notesChanged = (ids, draft = {}, saved = {}) =>
  ids.some((id) => (draft[id] ?? '').trim() !== (saved[id] ?? '').trim());
