import { useOutletContext } from 'react-router';

// The GET /api/catalogue state that <PublicLayout> loads once ({ status, data, error,
// reload }, as from useApi). Only for pages rendered inside PublicLayout.
export function useCatalogue() {
  return useOutletContext();
}
