import { Outlet } from 'react-router';
import { getCatalogue } from '../../api/catalogue.js';
import { useApi } from '../../api/useApi.js';
import PublicFooter from './PublicFooter.jsx';
import PublicHeader from './PublicHeader.jsx';
import {
  CustomerNotificationsBoundary,
  CustomerNotificationWarning,
} from '../customer/CustomerNotificationsContext.jsx';
import './public.css';

// The shell of the three F1 catalogue pages (/, /goi, /goi/:packageId) and of the two F3
// customer pages (/chat, /yeu-cau), after the export's CustomerLayout: the prototype
// header, main, and the four-column footer. Sign-in, the role homes and Admin keep
// components/Layout.jsx.
//
// GET /api/catalogue is loaded here once for the whole public area: K1 and K2 read it
// through useCatalogue() (the outlet context) and the footer lists its services, so
// moving between the three pages sends no new request and the footer adds none on K1
// and K2. K3 loads its own package and the footer still uses this answer. The booking
// request form (/yeu-cau) takes its packages and extras from this same answer.
export default function PublicLayout() {
  const catalogue = useApi(getCatalogue);
  return (
    <CustomerNotificationsBoundary>
      <div className="pub">
        <PublicHeader />
        <main className="pub-main" tabIndex={-1}>
          <CustomerNotificationWarning />
          <Outlet context={catalogue} />
        </main>
        <PublicFooter catalogue={catalogue} />
      </div>
    </CustomerNotificationsBoundary>
  );
}
