import { request } from './client.js';

// docs/api/catalogue.md. Both endpoints are public; request() still sends a token if
// there is one, and the server ignores it.
export const getCatalogue = () => request('/api/catalogue');

export const getPackage = (packageId) =>
  request('/api/catalogue/packages/' + encodeURIComponent(packageId));
