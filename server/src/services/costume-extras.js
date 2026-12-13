// The one server-owned list of the catalogue extras that are costumes (PO 36). Owner: Hằng, as
// agreed with Vy on 9 December 2026. The customer's booking request (conversations-customer.js)
// passes it to Vy's `invalidateProposalForRequest`; Yến's booking creation imports this same list.
// A change of only these extras keeps an agreed time; every other extra, `Trang điểm` included,
// does not. Never read from a request body, never guessed from a name prefix.

/** @type {readonly string[]} */
export const COSTUME_EXTRAS = Object.freeze(['Thuê áo cử nhân', 'Thuê áo dài']);
