// Display names for resource keys such as `staff:mai`. A key is never shown on screen.
// `details` is the proposal's resourceDetails ([{id, name}], name may be null); `lookup` is
// a Map from GET /api/availability/resources. A key without a name gets a neutral word.
export function lookupFrom(resources) {
  const list = resources?.data;
  if (!list) return new Map();
  return new Map([...list.staff, ...list.rooms].map((r) => [r.resource, r.name]));
}

export function makeName(details, lookup) {
  const own = new Map((details ?? []).filter((r) => r.name).map((r) => [r.id, r.name]));
  return (id) =>
    own.get(id) ??
    lookup?.get(id) ??
    (id.startsWith('room:') ? 'Phòng chưa rõ tên' : 'Nhân viên chưa rõ tên');
}
