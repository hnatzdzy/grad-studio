// Inject before loading /dang-nhap on an isolated local preview in a fresh
// browser context. Use ?probe=background or ?probe=link and await window.googleProbe.
// The chooser, HTTP challenge and link response are browser fixtures. No external I/O.
/* global window,document,location,Response,Event,setTimeout */
if (!['localhost', '127.0.0.1'].includes(location.hostname)) throw new Error('Local QA only');
const mode = new window.URLSearchParams(location.search).get('probe');
if (!['background', 'link'].includes(mode)) throw new Error('Choose a Google probe');
let count = 0;
let rejectChallenge;
const request = window.fetch;
window.fetch = async (url, options) => {
  if (url !== '/api/auth/google') return request(url, options);
  if (mode === 'background')
    return new Promise((_, reject) => {
      rejectChallenge = reject;
    });
  if (options.method === 'GET')
    return Response.json({ enabled: true, clientId: 'test', nonce: 'test' });
  count++;
  if (count === 1) return Response.json({ step: 'link' }, { status: 202 });
  return Response.json(
    {
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Mật khẩu không đúng.',
        details: { fields: { password: 'Mật khẩu không đúng.' } },
      },
    },
    { status: 401 },
  );
};
let choose;
window.google = {
  accounts: {
    id: {
      initialize({ callback }) {
        choose = callback;
      },
      renderButton(el) {
        const button = document.createElement('button');
        button.id = 'fake-chooser';
        button.textContent = 'Google test';
        button.onclick = () => choose({ credential: 'offline' });
        el.append(button);
      },
    },
  },
};
async function until(check) {
  for (let i = 0; i < 250; i++) {
    const element = check();
    if (element) return element;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error('Missing probe condition: ' + String(check));
}
window.googleProbe = (async () => {
  if (mode === 'background') {
    const email = await until(() => document.querySelector('#login-email'));
    await until(() => rejectChallenge);
    email.focus();
    rejectChallenge(new Error('offline'));
    await until(() => document.querySelector('.google-entry [role=alert]'));
    if (document.activeElement !== email) throw new Error('Google took focus from email');
  } else {
    const button = await until(() => document.querySelector('#fake-chooser'));
    button.click();
    const password = await until(() => document.querySelector('#google-password'));
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(
      password,
      'wrong',
    );
    password.dispatchEvent(new Event('input', { bubbles: true }));
    const send = document.querySelector('.google-complete button[type=submit]');
    send.focus();
    send.click();
    await until(() => count === 2);
    await until(() => document.querySelector('#google-password-error,.google-entry [role=alert]'));
    if (
      !password.isConnected ||
      document.activeElement !== password ||
      password.getAttribute('aria-invalid') !== 'true' ||
      !document
        .querySelector('#google-password-error')
        ?.textContent.includes('Mật khẩu không đúng.')
    )
      throw new Error('Password error lost its field or focus');
  }
  return mode + ' passed';
})();
