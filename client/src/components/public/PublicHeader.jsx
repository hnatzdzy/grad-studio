import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../auth/useAuth.js';
import { ROLE_HOME, ROLE_HOME_LABEL } from '../../auth/roles.js';
import { keepDialogTabFocus } from '../keepDialogTabFocus.js';
import CustomerAccountMenu from '../customer/CustomerAccountMenu.jsx';
import CustomerNotifications from '../customer/CustomerNotifications.jsx';
import Logo from './Logo.jsx';

// The header of the export (components/customer/Header.tsx) on the F1 pages.
// - Logo left, Trang chủ (/) and Gói chụp in the middle, the account right; the current page
//   is underlined, not filled.
// - On / the header floats over the hero: transparent at the top, cream once the page
//   has scrolled more than 40 px (the export's threshold). On /goi and /goi/:id it sticks
//   to the top on cream.
// - Under 80rem the links move into a drawer: a modal <dialog> (focus stays inside,
//   Escape and Đóng menu close it, focus goes back to the menu button), closed again on
//   every navigation. The export keeps its menu button below 1024 px; 80rem is the app's
//   breakpoint that matches it at 360, 768 and 1280.
// Only what exists is linked. A signed-in customer gets Tin nhắn (/chat, F3) as in the
// export. F7 adds the customer's real schedule and reminders; registration remains out
// of scope. Other roles still get only their own home. The booking request (/yeu-cau) is
// reached from the chat and the package pages, not from the menu; Chọn ảnh and Nhận ảnh
// belong to one booking and are reached from it.
const SCROLL_THRESHOLD = 40;
const DESKTOP = '(min-width: 80rem)';

const NAV = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/goi', label: 'Gói chụp', end: false },
];

// F3: the customer's chat. Only a customer sees it; the guard of /chat would show any
// other role "no access".
const CHAT = { to: '/chat', label: 'Tin nhắn', end: false };
const REMINDERS = { to: '/thong-bao', label: 'Thông báo', end: false };

const firstLetter = (name) => (name.trim().split(/\s+/).pop() ?? '').charAt(0).toUpperCase();
const shortName = (name) => name.trim().split(/\s+/).pop() ?? name;

function navClass({ isActive }) {
  return isActive ? 'pub-nav-link is-active' : 'pub-nav-link';
}

function UserChip({ user }) {
  return (
    <Link to={ROLE_HOME[user.role]} className="pub-user" title={user.name}>
      <span className="pub-avatar" aria-hidden="true">
        {firstLetter(user.name)}
      </span>
      <span className="pub-user-name">
        <span className="pub-visually-hidden">{ROLE_HOME_LABEL[user.role]}, </span>
        {shortName(user.name)}
      </span>
    </Link>
  );
}

export default function PublicHeader() {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const drawer = useRef(null);
  const toggle = useRef(null);
  const header = useRef(null);

  const signedIn = status === 'signedIn';
  const isCustomer = signedIn && user.role === 'customer';
  const home = pathname === '/';
  const clear = home && !scrolled;
  // From K2 and K3, signing in comes back to the same page (LoginPage reads ?next=).
  const loginTo = home ? '/dang-nhap' : `/dang-nhap?next=${encodeURIComponent(pathname + search)}`;
  const links = signedIn
    ? [
        ...NAV,
        ...(isCustomer ? [CHAT] : []),
        {
          to: ROLE_HOME[user.role],
          label: ROLE_HOME_LABEL[user.role],
          end: user.role !== 'customer',
        },
      ]
    : NAV;
  const drawerLinks = isCustomer ? [...links, REMINDERS] : links;

  useEffect(() => {
    if (!isCustomer) return undefined;
    function close(event) {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      header.current?.querySelectorAll('.customer-popover[open]').forEach((menu) => {
        if (event.type !== 'keydown' && menu.contains(event.target)) return;
        menu.open = false;
        // Tab and Shift+Tab already chose the next target. Let it keep focus.
        if (event.type === 'focusin') return;
        const interactive = event.target.closest?.('button, a, input, summary, select, textarea');
        if (event.type === 'keydown' || !interactive) {
          // Prevent a background pointer's native default from blurring the restored trigger.
          if (event.type === 'pointerdown') event.preventDefault();
          menu.querySelector('summary').focus();
        }
      });
    }
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
      document.removeEventListener('keydown', close);
    };
  }, [isCustomer]);

  useEffect(() => {
    header.current?.querySelectorAll('.customer-popover[open]').forEach((menu) => {
      menu.open = false;
    });
  }, [pathname, search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Every navigation closes the drawer; so does widening the window past 48rem, where
  // the drawer is not drawn.
  useEffect(() => {
    drawer.current?.close();
  }, [pathname, search]);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP);
    const onChange = () => query.matches && drawer.current?.close();
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const openDrawer = () => {
    drawer.current.showModal();
    setOpen(true);
  };

  const onDrawerClose = () => {
    setOpen(false);
    toggle.current?.focus();
  };

  function handleSignOut() {
    drawer.current?.close();
    signOut();
    navigate('/dang-nhap');
  }

  const className = [
    'pub-header',
    home ? 'is-home' : 'is-page',
    clear ? 'is-clear' : 'is-solid',
  ].join(' ');

  return (
    <header className={className} ref={header}>
      <div className="pub-header-inner">
        <Logo />

        <nav aria-label="Điều hướng chính" className="pub-nav">
          <ul>
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={navClass}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={'pub-account' + (isCustomer ? ' customer-header-actions' : '')}>
          {signedIn && (
            <>
              {isCustomer ? (
                <>
                  <CustomerNotifications key={user.id} />
                  <CustomerAccountMenu user={user} onSignOut={handleSignOut} />
                </>
              ) : (
                <>
                  <UserChip user={user} />
                  <button type="button" className="pub-text-action" onClick={handleSignOut}>
                    Đăng xuất
                  </button>
                </>
              )}
            </>
          )}
          {status === 'signedOut' && (
            <Link to={loginTo} className="pub-text-action pub-login">
              Đăng nhập
            </Link>
          )}
        </div>

        <button
          ref={toggle}
          type="button"
          className="pub-menu-button"
          aria-label="Mở menu"
          aria-expanded={open}
          aria-controls="pub-drawer"
          onClick={openDrawer}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <path
              d="M3 6h16M3 11h16M3 16h16"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      <dialog
        ref={drawer}
        id="pub-drawer"
        className="pub-drawer"
        aria-label="Menu"
        onClose={onDrawerClose}
        onKeyDown={keepDialogTabFocus}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {open && (
          <div className="pub-drawer-panel">
            <div className="pub-drawer-head">
              {signedIn ? <UserChip user={user} /> : <p className="pub-drawer-title">Menu</p>}
              <button
                type="button"
                className="pub-icon-button"
                aria-label="Đóng menu"
                autoFocus
                onClick={() => drawer.current.close()}
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M5 5l10 10M15 5 5 15"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <nav aria-label="Điều hướng chính trong menu" className="pub-drawer-nav">
              <ul>
                {drawerLinks.map((link) => (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      end={link.end}
                      className="pub-drawer-link"
                      onClick={() => drawer.current.close()}
                    >
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="pub-drawer-foot">
              {signedIn && (
                <button type="button" className="pub-drawer-link" onClick={handleSignOut}>
                  Đăng xuất
                </button>
              )}
              {status === 'signedOut' && (
                <Link to={loginTo} className="pub-drawer-login">
                  Đăng nhập
                </Link>
              )}
            </div>
          </div>
        )}
      </dialog>
    </header>
  );
}
