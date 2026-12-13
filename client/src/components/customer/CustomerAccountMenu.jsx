import { useRef } from 'react';
export default function CustomerAccountMenu({ user, onSignOut }) {
  const menu = useRef(null);
  const short = user.name.trim().split(/\s+/).at(-1);
  return (
    <details
      ref={menu}
      name="customer-header-menu"
      className="customer-popover customer-account-menu"
    >
      <summary className="pub-user" aria-label={'Tài khoản ' + user.name}>
        <span className="pub-avatar" aria-hidden="true">
          {short?.[0]}
        </span>
        <span className="pub-user-name">{short}</span>
      </summary>
      <div className="customer-popover-panel">
        <p>
          <strong>{user.name}</strong>
          <small>Khách hàng</small>
        </p>
        <button type="button" onClick={onSignOut}>
          Đăng xuất
        </button>
      </div>
    </details>
  );
}
