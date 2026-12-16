import { useRef } from 'react';
export default function CustomerAccountMenu({ user, onSignOut }) {
  const menu = useRef(null);
  const short = user.name.trim().split(/\s+/).at(-1);
  return (
    <details
      ref={menu}
      name="customer-header-menu"
      className="customer-popover customer-account-menu studio-popover studio-account"
    >
      <summary className="customer-account-trigger" aria-label={'Tài khoản ' + user.name}>
        <span className="studio-avatar" aria-hidden="true">
          {short?.[0]}
        </span>
        <span className="studio-account-copy">
          <strong>{short}</strong>
          <small>Khách hàng</small>
        </span>
      </summary>
      <div className="customer-popover-panel studio-popover-panel">
        <p className="studio-account-heading">
          <strong>{user.name}</strong>, <span>Khách hàng</span>
        </p>
        <button type="button" onClick={onSignOut}>
          Đăng xuất
        </button>
      </div>
    </details>
  );
}
