import { useCallback, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { getMyConversation, sendBookingRequest } from '../../api/conversations.js';
import { useApi } from '../../api/useApi.js';
import { useAuth } from '../../auth/useAuth.js';
import AsyncView from '../../components/AsyncView.jsx';
import { formatDuration, formatPrice } from '../../components/catalogue/format.js';
import { useCatalogue } from '../../components/public/useCatalogue.js';
import { threadHref } from '../../components/customer/ThreadList.jsx';
import { handOff } from '../../components/customer/chatHandoff.js';
import { useViewToken } from '../../components/customer/useViewToken.js';
import '../../components/customer/customer.css';

// K6, F3: a booking request (export: BookingRequestPage.tsx), sent with
// POST /api/conversations/messages as kind bookingRequest
// (docs/api/conversations-customer.md, *The booking request payload*).
// - Packages and extras come from the GET /api/catalogue that PublicLayout already holds.
//   ?packageId= preselects a package of that answer; an ID it does not have is never sent.
//   ?conversationId= (from a thread) goes into the body; the server decides the thread.
// - From a thread (O1, brief of 10/12/2026 18:45) the form starts from the customer's latest
//   stored bookingRequest of that thread, read with GET /api/conversations/{id}: package or
//   Chưa chọn gói, shoot type, headcount, the Vietnam day and time of preferredStart, extras.
//   Never from the proposal, never from an older request, and ?packageId= is then ignored (the
//   chat link may carry the proposal's package). The message starts empty. A thread without a
//   request starts empty. A saved package or extra the catalogue no longer has, or a time that
//   cannot be read, is named above its control and left unselected, never swapped silently.
//   The form is filled once per thread and session, only when both answers are there; until
//   then it is not shown, and a failed read shows its error with Thử lại, never an empty form.
// - When the catalogue is reloaded on the open form (Tải lại danh sách gói, brief of 10/12/2026
//   20:04), nothing typed is replaced. A chosen extra the catalogue no longer has stays in the
//   draft, is named with what it changes, and blocks sending until the customer takes it out;
//   it is never dropped from the body on its own. A chosen package that is gone is named and must
//   be chosen again; the head count typed stays.
// - packageId is a catalogue ID or null ("Chưa chọn gói"). shootType is sent only without a
//   package (with one the server copies the package's). headcount: required within the
//   package's headcountLimits for a perPerson package, optional 1 to 100 without a package,
//   never sent for a fixed package.
// - The day and time are a wish, sent as YYYY-MM-DDTHH:MM:00+07:00. Past days, today and
//   any hour are accepted: the studio checks the schedule and proposes a time in the chat.
// - No total is computed and no slot is held: the list price is shown as the catalogue
//   gives it. The export's representative field, total, extra prices, minimum date, fixed
//   start times, 20-person minimum and its own shoot type list are not built (contract).
// - After the first try every field is checked on each change; a 400's field messages go
//   next to their control, others above the form. The button cannot send twice.
// - The answer belongs to the submit that sent it (useViewToken): only if the user is still
//   on this form, at the same URL entry and in the same session does it open the chat or
//   show its errors. Left, moved to another /yeu-cau entry or signed out: no move, no
//   notice, nothing handed over; on the same form the button is released and what was typed
//   stays. The server keeps a request it accepted; the chat shows it when opened.

const NONE = 'none';
const TEXT_MAX = 2000;
const SHOOT_MAX = 100;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}/;
const WHOLE = /^\d+$/;

const EMPTY = { shootType: '', headcount: '', date: '', time: '', extras: [], text: '' };
const NOTHING_GONE = { packageName: null, extras: [], time: false };
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const HAS_OFFSET = /(?:Z|[+-]\d{2}:\d{2})$/;

// The latest bookingRequest the customer sent in this thread. messages[] is oldest first
// (docs/api/conversations-admin.md), so the last match is the latest one, whatever its package.
function latestRequest(conversation) {
  const messages = Array.isArray(conversation?.messages) ? conversation.messages : [];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (m?.kind === 'bookingRequest' && m.senderId === conversation.customerId && m.request) {
      return m.request;
    }
  }
  return null;
}

// The day and time in Vietnam (+07:00) of an ISO instant, the same in every browser time zone:
// the instant is moved by 7 hours and read in UTC. Null without an explicit offset (a local
// time would depend on the browser) or when it is not a time.
function vietnamDayTime(iso) {
  if (typeof iso !== 'string' || !HAS_OFFSET.test(iso)) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  const shifted = new Date(ms + VN_OFFSET_MS).toISOString();
  return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}

// The form values a stored request gives with the catalogue of now. picked: NONE for a request
// without a package, the packageId when the catalogue still has it, '' (nothing selected, the
// customer must choose) when it does not. What could not be carried over is listed in gone.
function prefillOf(request, packages, extras) {
  const known = new Set(extras.map((e) => e.name));
  const saved = Array.isArray(request.extras)
    ? request.extras.filter((name) => typeof name === 'string')
    : [];
  const when = vietnamDayTime(request.preferredStart);
  const packageId = typeof request.packageId === 'string' ? request.packageId : null;
  const pkg = packageId ? packages.find((p) => p.packageId === packageId) : null;
  return {
    picked: packageId === null ? NONE : pkg ? pkg.packageId : '',
    values: {
      shootType: typeof request.shootType === 'string' ? request.shootType : '',
      headcount: Number.isInteger(request.headcount) ? String(request.headcount) : '',
      date: when?.date ?? '',
      time: when?.time ?? '',
      extras: saved.filter((name) => known.has(name)),
      text: '',
    },
    gone: {
      packageName: packageId && !pkg ? request.package || packageId : null,
      extras: saved.filter((name) => !known.has(name)),
      time: !when,
    },
  };
}

// missing: chosen extras the catalogue of now no longer has (it was reloaded after the form was
// filled). They are never left out silently: the customer takes them out with the button.
function check(values, choice, pkg, missing = []) {
  const errors = {};
  if (missing.length) {
    errors['request.extras'] =
      `Bỏ ${missing.join(', ')} khỏi yêu cầu trước khi gửi, vì danh mục không còn dịch vụ này.`;
  }
  if (choice !== NONE && !pkg) {
    errors['request.packageId'] = 'Chọn một gói chụp, hoặc chọn Chưa chọn gói.';
  }
  if (choice === NONE) {
    const shoot = values.shootType.trim();
    if (!shoot || shoot.length > SHOOT_MAX) {
      errors['request.shootType'] = `Nhập loại buổi chụp (tối đa ${SHOOT_MAX} ký tự).`;
    }
  }
  const count = values.headcount.trim();
  if (pkg?.pricing === 'perPerson') {
    const { min, max } = pkg.headcountLimits;
    if (!WHOLE.test(count) || Number(count) < min || Number(count) > max) {
      errors['request.headcount'] = `Nhập số người nguyên từ ${min} đến ${max}.`;
    }
  } else if (choice === NONE && count) {
    if (!WHOLE.test(count) || Number(count) < 1 || Number(count) > 100) {
      errors['request.headcount'] = 'Nhập số người nguyên từ 1 đến 100.';
    }
  }
  if (!DATE.test(values.date) || !TIME.test(values.time)) {
    errors['request.preferredStart'] = 'Chọn ngày giờ mong muốn.';
  }
  const text = values.text.trim();
  if (!text) errors.text = 'Nhập lời nhắn cho studio.';
  else if (text.length > TEXT_MAX) errors.text = `Lời nhắn tối đa ${TEXT_MAX} ký tự.`;
  return errors;
}

// The reference price may wrap only after a thousands dot or the slash (350.<wbr>000đ/<wbr>người),
// as the F1 price card does: with the browser text at 200 % at 360 px it is wider than the
// card. The text is unchanged and stays on one line while it fits.
function breakablePrice(text) {
  return text.split(/(?<=[./])/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]));
}

function Skeleton({ label }) {
  return (
    <div className="cu-form-skeleton" role="status" aria-label={label}>
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="cu-skeleton-row" aria-hidden="true" />
      ))}
    </div>
  );
}

// The ID of each error key's control, when that control is on screen.
function controlOf(key, { choice, pkg, extras, missing }) {
  if (key === 'request.packageId') return 'yc-pkg-0';
  if (key === 'request.shootType') return choice === NONE ? 'yc-shoot' : null;
  if (key === 'request.headcount') {
    return pkg?.pricing === 'perPerson' || choice === NONE ? 'yc-headcount' : null;
  }
  if (key === 'request.preferredStart') return 'yc-date';
  if (key === 'request.extras') {
    if (missing.length) return 'yc-extras-drop';
    return extras.length ? 'yc-extra-0' : null;
  }
  if (key === 'text') return 'yc-text';
  return null;
}

export default function BookingRequestPage() {
  const catalogue = useCatalogue();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const queryPackage = params.get('packageId') || null;
  const fromThread = params.get('conversationId') || undefined;

  const packages = catalogue.data?.packages ?? [];
  const extras = catalogue.data?.extras ?? [];
  const services = catalogue.data?.services ?? [];
  const ready = catalogue.status === 'ready';

  // undefined: the user has not chosen yet, so the package of the URL applies if the
  // catalogue has it. NONE: "Chưa chọn gói". Otherwise a packageId.
  const [picked, setPicked] = useState(undefined);
  const [values, setValues] = useState(EMPTY);
  const [tried, setTried] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [sending, setSending] = useState(false);
  const busy = useRef(false);
  const page = useViewToken('page');
  const view = useViewToken(location.key);
  const form = useRef(null);
  const title = useRef(null);

  // The thread the form was opened from, read once per thread and session. Without a thread
  // nothing is requested. useApi drops an answer of an earlier thread, session or mount.
  const loadThread = useCallback(
    () => (fromThread && user ? getMyConversation(fromThread) : Promise.resolve(null)),
    [fromThread, user],
  );
  const thread = useApi(loadThread);
  const [gone, setGone] = useState(NOTHING_GONE);
  // request: undefined until the form was filled for this thread and session, then the
  // request it was filled from, or null when the thread has none.
  const [source, setSource] = useState({ key: fromThread, user, request: undefined });
  if (source.key !== fromThread || source.user !== user) {
    // Another thread or session on the same mounted form: nothing of the earlier one stays.
    setSource({ key: fromThread, user, request: undefined });
    setPicked(undefined);
    setValues(EMPTY);
    setTried(false);
    setServerErrors({});
    setFormError(null);
    setGone(NOTHING_GONE);
  } else if (
    fromThread &&
    source.request === undefined &&
    ready &&
    thread.status === 'ready' &&
    thread.data?.conversation
  ) {
    // Filled once, before the form is first drawn; later catalogue answers change nothing.
    const request = latestRequest(thread.data.conversation);
    setSource({ ...source, request });
    if (request) {
      const start = prefillOf(request, packages, extras);
      setPicked(start.picked);
      setValues(start.values);
      setGone(start.gone);
    }
  }
  const threadPending = Boolean(fromThread) && source.request === undefined;

  // With a thread the saved request decides the package; the URL's package is not used.
  const queryKnown =
    !fromThread && queryPackage && packages.some((p) => p.packageId === queryPackage);
  const choice = picked ?? (queryKnown ? queryPackage : '');
  const pkg = choice && choice !== NONE ? packages.find((p) => p.packageId === choice) : null;
  const queryGone = !fromThread && ready && queryPackage && !queryKnown && picked === undefined;
  // A saved package the catalogue no longer has, while nothing else is chosen.
  const savedPackageGone = ready && gone.packageName && choice === '';
  const pickedGone = ready && picked && picked !== NONE && !pkg;
  const serviceName = (id) => services.find((s) => s.serviceId === id)?.name;

  // Brief of 20:04: the catalogue can be reloaded on this form (Tải lại danh sách gói) after it
  // was filled. Both lists below are read against the catalogue of now, never a snapshot.
  // missingExtras: chosen, and no longer in the catalogue: kept in the draft, named with what
  // it changes, and sending waits until the customer takes them out. leftOutExtras: taken out
  // (when the form was filled, or by that button) and still not in the catalogue.
  const knownExtras = new Set(extras.map((e) => e.name));
  const missingExtras = ready ? values.extras.filter((name) => !knownExtras.has(name)) : [];
  const leftOutExtras = ready ? gone.extras.filter((name) => !knownExtras.has(name)) : [];

  const clientErrors = tried ? check(values, choice, pkg, missingExtras) : {};
  const errors = { ...serverErrors, ...clientErrors };
  const context = { choice, pkg, extras, missing: missingExtras };
  const fieldErrors = {};
  const otherErrors = [];
  for (const [key, message] of Object.entries(errors)) {
    if (controlOf(key, context)) fieldErrors[key] = message;
    else otherErrors.push(message);
  }
  const errorCount = Object.keys(fieldErrors).length;

  const clearServer = (key) =>
    setServerErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });

  const set = (name, key) => (event) => {
    setValues((v) => ({ ...v, [name]: event.target.value }));
    clearServer(key);
  };

  const pick = (event) => {
    setPicked(event.target.value);
    clearServer('request.packageId');
    clearServer('request.headcount');
    clearServer('request.shootType');
  };

  const toggleExtra = (name) => {
    setValues((v) => ({
      ...v,
      extras: v.extras.includes(name) ? v.extras.filter((x) => x !== name) : [...v.extras, name],
    }));
    clearServer('request.extras');
  };

  // The customer's own choice: the missing extras leave the draft and are listed as left out.
  const dropMissing = () => {
    const dropped = missingExtras;
    setValues((v) => ({ ...v, extras: v.extras.filter((name) => !dropped.includes(name)) }));
    setGone((g) => ({
      ...g,
      extras: [...g.extras.filter((n) => !dropped.includes(n)), ...dropped],
    }));
    clearServer('request.extras');
    // The button goes away; the note that lists what was left out takes the focus.
    window.requestAnimationFrame(() => form.current?.querySelector('#yc-extras-saved')?.focus());
  };

  function focusFirst(found) {
    const first = Object.keys(found)
      .map((key) => controlOf(key, context))
      .find(Boolean);
    const element = first ? form.current?.querySelector(`#${first}`) : null;
    if (element) element.focus();
    else form.current?.querySelector('.cu-form-error')?.focus();
  }

  function build() {
    // check() has refused extras the catalogue no longer has, so the draft's list is sent as is.
    const body = {
      packageId: pkg ? pkg.packageId : null,
      preferredStart: `${values.date}T${values.time.slice(0, 5)}:00+07:00`,
      extras: values.extras,
    };
    const count = values.headcount.trim();
    if (!pkg) {
      body.shootType = values.shootType.trim();
      if (count) body.headcount = Number(count);
    } else if (pkg.pricing === 'perPerson') {
      body.headcount = Number(count);
    }
    return body;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy.current) return;
    setTried(true);
    setServerErrors({});
    setFormError(null);
    const found = check(values, choice, pkg, missingExtras);
    if (Object.keys(found).length) {
      focusFirst(found);
      return;
    }
    busy.current = true;
    setSending(true);
    const sentFrom = view.capture();
    const sentOn = page.capture();
    // Released when the answer came for a form that is still open but no longer where it
    // was sent from: no error, no move.
    const release = () => {
      if (!page.isCurrent(sentOn)) return;
      busy.current = false;
      setSending(false);
    };
    try {
      const { conversation } = await sendBookingRequest(values.text.trim(), build(), fromThread);
      if (!view.isCurrent(sentFrom)) {
        release();
        return;
      }
      const moved = fromThread !== undefined && conversation.conversationId !== fromThread;
      handOff(
        user,
        conversation,
        moved
          ? 'Đã gửi yêu cầu đặt lịch. Cuộc trò chuyện trước đã có booking hoặc đã hoàn thành, nên yêu cầu được đưa vào cuộc trò chuyện này.'
          : 'Đã gửi yêu cầu đặt lịch. Studio sẽ trả lời trong cuộc trò chuyện này.',
      );
      navigate(threadHref(conversation.conversationId));
    } catch (error) {
      if (!view.isCurrent(sentFrom)) {
        release();
        return;
      }
      busy.current = false;
      setSending(false);
      const fields = error.fields ?? {};
      setServerErrors(fields);
      const threadProblem =
        fromThread !== undefined &&
        ('conversationId' in fields || ['NOT_FOUND', 'FORBIDDEN'].includes(error.code));
      setFormError({
        message: Object.keys(fields).length ? null : error.message,
        threadProblem,
        packageGone: 'request.packageId' in fields,
      });
      // The messages are drawn on the next render; the controls are already there.
      window.requestAnimationFrame(() => focusFirst(fields));
    }
  }

  const reloadCatalogue = () => {
    title.current?.focus();
    setFormError(null);
    catalogue.reload();
  };

  const describe = (...ids) => ids.filter(Boolean).join(' ') || undefined;
  const err = (key, id) => (fieldErrors[key] ? `${id}-error` : null);
  const errorText = (name, id) =>
    fieldErrors[name] ? (
      <p id={`${id}-error`} className="field-error cu-field-error">
        {fieldErrors[name]}
      </p>
    ) : null;

  const back = fromThread
    ? { to: threadHref(fromThread), label: 'Về cuộc trò chuyện' }
    : queryKnown
      ? { to: `/goi/${encodeURIComponent(queryPackage)}`, label: 'Về trang gói' }
      : { to: '/goi', label: 'Xem các gói' };

  // The catalogue first, then the thread: the form is drawn only when both are there.
  const reason = catalogue.error?.message?.trim();
  const catalogueMessage = 'Không tải được danh sách gói chụp.';
  const threadFailed = fromThread && thread.status === 'error';
  const loadState =
    catalogue.status !== 'ready'
      ? {
          status: catalogue.status,
          error: {
            message:
              reason && reason !== 'Có lỗi xảy ra, vui lòng thử lại.'
                ? `${catalogueMessage} ${reason}`
                : catalogueMessage,
          },
          onRetry: catalogue.reload,
          loadingView: <Skeleton label="Đang tải danh sách gói" />,
        }
      : threadFailed
        ? {
            status: 'error',
            error: {
              message:
                `Chưa tải được yêu cầu trước của bạn trong cuộc trò chuyện này. ${thread.error?.message ?? ''}`.trim(),
            },
            onRetry: () => {
              title.current?.focus();
              thread.reload();
            },
          }
        : {
            status: threadPending ? 'loading' : 'ready',
            loadingView: <Skeleton label="Đang tải yêu cầu trước của bạn" />,
          };
  // Thử lại does not help a thread that is not there or not hers.
  const threadClosed =
    threadFailed &&
    catalogue.status === 'ready' &&
    (['NOT_FOUND', 'FORBIDDEN'].includes(thread.error?.code) ||
      'conversationId' in (thread.error?.fields ?? {}));

  const perPerson = pkg?.pricing === 'perPerson';
  const showCount = perPerson || choice === NONE;
  const generalMessages = [...(formError?.message ? [formError.message] : []), ...otherErrors];

  return (
    <div className="cu-request">
      <Link to={back.to} className="cu-back cu-back-always">
        <span aria-hidden="true">←</span> {back.label}
      </Link>
      <h1 ref={title} tabIndex={-1} className="cu-title">
        Gửi yêu cầu đặt lịch
      </h1>
      <p className="cu-lead">
        Cho studio biết bạn muốn chụp gì và khi nào. Studio kiểm tra lịch rồi trả lời bạn trong
        chat.
      </p>
      {fromThread && (
        <p className="cu-dashed cu-context">
          Bạn gửi yêu cầu từ một cuộc trò chuyện. Nếu cuộc trò chuyện đó đã có booking hoặc đã hoàn
          thành, studio đưa yêu cầu sang cuộc trò chuyện đang mở của bạn, hoặc một cuộc trò chuyện
          mới.
        </p>
      )}

      <AsyncView {...loadState}>
        <div className="cu-request-grid">
          <form ref={form} className="cu-form" noValidate onSubmit={handleSubmit}>
            {fromThread && (
              <p className="cu-callout" id="yc-source">
                {source.request
                  ? 'Form đã điền sẵn theo yêu cầu đặt lịch gần nhất bạn gửi trong cuộc trò chuyện này. Bạn chỉ sửa phần muốn đổi và viết lời nhắn mới.'
                  : 'Cuộc trò chuyện này chưa có yêu cầu đặt lịch nào. Bạn chọn gói, thời gian và dịch vụ thêm bên dưới.'}
              </p>
            )}
            {tried && (errorCount > 0 || generalMessages.length > 0) && (
              <div className="form-error cu-form-error" role="alert" tabIndex={-1}>
                {errorCount > 0 && <p>Còn {errorCount} chỗ cần sửa, xem ghi chú đỏ dưới từng ô.</p>}
                {generalMessages.map((message, i) => (
                  <p key={i}>{message}</p>
                ))}
                {formError?.threadProblem && (
                  <p>
                    <Link
                      to={
                        queryKnown
                          ? `/yeu-cau?packageId=${encodeURIComponent(queryPackage)}`
                          : '/yeu-cau'
                      }
                    >
                      Gửi yêu cầu không gắn với cuộc trò chuyện này
                    </Link>
                  </p>
                )}
              </div>
            )}

            <fieldset className="cu-fieldset">
              <legend>Gói chụp</legend>
              {queryGone && (
                <p className="cu-callout" id="yc-pkg-query">
                  Gói trong đường dẫn không còn trong danh mục. Bạn chọn gói khác, hoặc chọn Chưa
                  chọn gói để studio tư vấn.
                </p>
              )}
              {savedPackageGone && (
                <p className="cu-callout" id="yc-pkg-saved">
                  Gói chụp trong yêu cầu trước của bạn ({gone.packageName}) không còn trong danh
                  mục. Bạn chọn gói khác, hoặc chọn Chưa chọn gói để studio tư vấn.
                </p>
              )}
              {pickedGone && (
                <p className="cu-callout" id="yc-pkg-gone">
                  Gói bạn chọn không còn trong danh mục. Bạn chọn lại nhé.
                </p>
              )}
              {ready && packages.length === 0 && (
                <p className="cu-callout">
                  Studio chưa mở gói chụp nào trong danh mục. Bạn vẫn gửi được yêu cầu để studio tư
                  vấn.
                </p>
              )}
              <ul className="cu-options">
                {[...packages, null].map((option, i) => {
                  const value = option ? option.packageId : NONE;
                  const id = `yc-pkg-${i}`;
                  return (
                    <li key={value}>
                      <label className="cu-option" htmlFor={id}>
                        <input
                          id={id}
                          type="radio"
                          name="packageId"
                          value={value}
                          checked={choice === value}
                          onChange={pick}
                          aria-invalid={fieldErrors['request.packageId'] ? 'true' : undefined}
                          aria-describedby={describe(
                            err('request.packageId', 'yc-pkg'),
                            queryGone ? 'yc-pkg-query' : null,
                            savedPackageGone ? 'yc-pkg-saved' : null,
                            pickedGone ? 'yc-pkg-gone' : null,
                          )}
                        />
                        <span className="cu-option-text">
                          {option ? (
                            <>
                              <span className="cu-option-name">{option.name}</span>
                              {serviceName(option.serviceId) && (
                                <span className="cu-option-sub">
                                  Dịch vụ: {serviceName(option.serviceId)}
                                </span>
                              )}
                              <span className="cu-option-sub">
                                Giá tham khảo: {formatPrice(option.price, option.pricing)}
                              </span>
                              <span className="cu-option-sub">
                                {formatDuration(option.durationMinutes)} chụp, {option.editedPhotos}{' '}
                                ảnh chỉnh
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="cu-option-name">Chưa chọn gói</span>
                              <span className="cu-option-sub">
                                Studio tư vấn gói phù hợp trong chat.
                              </span>
                            </>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {errorText('request.packageId', 'yc-pkg')}
              {formError?.packageGone && (
                <button
                  type="button"
                  className="cu-button cu-button-outline"
                  onClick={reloadCatalogue}
                >
                  Tải lại danh sách gói
                </button>
              )}
              {pkg && <p className="cu-readonly">Loại buổi chụp: {pkg.shootType}</p>}
            </fieldset>

            {choice === NONE && (
              <div className="field cu-field">
                <label htmlFor="yc-shoot">Loại buổi chụp</label>
                <p id="yc-shoot-hint" className="cu-hint">
                  Mô tả ngắn buổi chụp bạn muốn, tối đa {SHOOT_MAX} ký tự.
                </p>
                <input
                  id="yc-shoot"
                  name="shootType"
                  autoComplete="off"
                  value={values.shootType}
                  onChange={set('shootType', 'request.shootType')}
                  aria-invalid={fieldErrors['request.shootType'] ? 'true' : undefined}
                  aria-describedby={describe('yc-shoot-hint', err('request.shootType', 'yc-shoot'))}
                />
                {errorText('request.shootType', 'yc-shoot')}
              </div>
            )}

            {showCount && (
              <div className="field cu-field">
                <label htmlFor="yc-headcount">
                  {perPerson ? 'Số người' : 'Số người (không bắt buộc)'}
                </label>
                <p id="yc-headcount-hint" className="cu-hint">
                  {perPerson
                    ? `Từ ${pkg.headcountLimits.min} đến ${pkg.headcountLimits.max} người. Giá tham khảo tính cho mỗi người.`
                    : 'Từ 1 đến 100 người, để studio biết quy mô buổi chụp.'}
                </p>
                <input
                  id="yc-headcount"
                  name="headcount"
                  type="number"
                  step="1"
                  min={perPerson ? pkg.headcountLimits.min : 1}
                  max={perPerson ? pkg.headcountLimits.max : 100}
                  value={values.headcount}
                  onChange={set('headcount', 'request.headcount')}
                  aria-invalid={fieldErrors['request.headcount'] ? 'true' : undefined}
                  aria-describedby={describe(
                    'yc-headcount-hint',
                    err('request.headcount', 'yc-headcount'),
                  )}
                />
                {errorText('request.headcount', 'yc-headcount')}
              </div>
            )}

            <fieldset className="cu-fieldset">
              <legend>Thời gian bạn muốn chụp</legend>
              <p id="yc-when-hint" className="cu-hint">
                Đây là mong muốn để studio tư vấn, chưa phải lịch đã giữ. Studio kiểm tra lịch thợ
                và phòng rồi đề xuất giờ trong chat.
              </p>
              {gone.time && (
                <p className="cu-callout" id="yc-when-saved">
                  Không đọc được thời gian trong yêu cầu trước của bạn. Bạn chọn lại ngày và giờ.
                </p>
              )}
              <div className="cu-when">
                <div className="field cu-field">
                  <label htmlFor="yc-date">Ngày</label>
                  <input
                    id="yc-date"
                    name="date"
                    type="date"
                    value={values.date}
                    onChange={set('date', 'request.preferredStart')}
                    aria-invalid={fieldErrors['request.preferredStart'] ? 'true' : undefined}
                    aria-describedby={describe(
                      'yc-when-hint',
                      gone.time ? 'yc-when-saved' : null,
                      err('request.preferredStart', 'yc-when'),
                    )}
                  />
                </div>
                <div className="field cu-field">
                  <label htmlFor="yc-time">Giờ bắt đầu</label>
                  <input
                    id="yc-time"
                    name="time"
                    type="time"
                    value={values.time}
                    onChange={set('time', 'request.preferredStart')}
                    aria-invalid={fieldErrors['request.preferredStart'] ? 'true' : undefined}
                    aria-describedby={describe(
                      'yc-when-hint',
                      gone.time ? 'yc-when-saved' : null,
                      err('request.preferredStart', 'yc-when'),
                    )}
                  />
                </div>
              </div>
              {errorText('request.preferredStart', 'yc-when')}
            </fieldset>

            <fieldset className="cu-fieldset">
              <legend>Dịch vụ thêm (không bắt buộc)</legend>
              <p id="yc-extras-hint" className="cu-hint">
                Không tính thêm tiền vào giá gói. Studio ghi dịch vụ thêm vào đề xuất sau khi tư
                vấn.
              </p>
              {missingExtras.length > 0 && (
                <div className="cu-callout" id="yc-extras-missing">
                  <p id="yc-extras-missing-text">
                    Studio vừa gỡ khỏi danh mục: {missingExtras.join(', ')}. Dịch vụ này đang có
                    trong yêu cầu của bạn nhưng không gửi được nữa. Yêu cầu gửi đi sẽ không có nó;
                    nếu bạn đã thống nhất lịch với studio, studio có thể phải đề xuất lại. Nếu vẫn
                    cần, bạn ghi trong lời nhắn.
                  </p>
                  <button
                    type="button"
                    id="yc-extras-drop"
                    className="cu-button cu-button-outline"
                    onClick={dropMissing}
                    aria-describedby={describe(
                      'yc-extras-missing-text',
                      err('request.extras', 'yc-extras'),
                    )}
                  >
                    Bỏ {missingExtras.join(', ')} khỏi yêu cầu
                  </button>
                </div>
              )}
              {leftOutExtras.length > 0 && (
                <p className="cu-callout" id="yc-extras-saved" tabIndex={-1}>
                  Không còn trong danh mục nên không có trong yêu cầu này:{' '}
                  {`${leftOutExtras.join(', ')}.`} Nếu vẫn cần, bạn ghi trong lời nhắn để studio tư
                  vấn.
                </p>
              )}
              {extras.length ? (
                <ul className="cu-options cu-options-two">
                  {extras.map((extra, i) => (
                    <li key={extra.name}>
                      <label className="cu-option" htmlFor={`yc-extra-${i}`}>
                        <input
                          id={`yc-extra-${i}`}
                          type="checkbox"
                          name="extras"
                          value={extra.name}
                          checked={values.extras.includes(extra.name)}
                          onChange={() => toggleExtra(extra.name)}
                          aria-invalid={fieldErrors['request.extras'] ? 'true' : undefined}
                          aria-describedby={describe(
                            'yc-extras-hint',
                            leftOutExtras.length ? 'yc-extras-saved' : null,
                            missingExtras.length ? 'yc-extras-missing' : null,
                            err('request.extras', 'yc-extras'),
                          )}
                        />
                        <span className="cu-option-text">
                          <span className="cu-option-name">{extra.name}</span>
                          <span className="cu-option-sub">{extra.description}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="cu-muted">Studio chưa có dịch vụ thêm.</p>
              )}
              {errorText('request.extras', 'yc-extras')}
            </fieldset>

            <div className="field cu-field">
              <label htmlFor="yc-text">Lời nhắn cho studio</label>
              <p id="yc-text-hint" className="cu-hint">
                Bắt buộc. Lời nhắn hiện trong cuộc trò chuyện cùng yêu cầu: concept, câu hỏi hoặc
                điều studio cần biết. Đã nhập {values.text.trim().length} trên {TEXT_MAX} ký tự.
              </p>
              <textarea
                id="yc-text"
                name="text"
                rows={4}
                value={values.text}
                onChange={set('text', 'text')}
                aria-invalid={fieldErrors.text ? 'true' : undefined}
                aria-describedby={describe('yc-text-hint', err('text', 'yc-text'))}
              />
              {errorText('text', 'yc-text')}
            </div>

            <div className="cu-submit">
              <button type="submit" className="cu-button" disabled={sending}>
                {sending ? 'Đang gửi yêu cầu…' : 'Gửi yêu cầu'}
              </button>
              <p className="cu-muted">
                Yêu cầu sẽ hiện trong cuộc trò chuyện với studio. Lịch chưa được giữ cho đến khi bạn
                đặt cọc.
              </p>
            </div>
          </form>

          <aside className="cu-info" aria-labelledby="yc-price-title">
            <h2 id="yc-price-title" className="cu-label">
              Giá tham khảo
            </h2>
            {pkg ? (
              <>
                <p className="cu-price-name">{pkg.name}</p>
                <p className="cu-price">{breakablePrice(formatPrice(pkg.price, pkg.pricing))}</p>
                <p className="cu-muted">
                  {perPerson
                    ? 'Giá cho một người. Studio ghi tổng giá theo số người trong đề xuất.'
                    : 'Giá cho cả buổi chụp.'}
                </p>
              </>
            ) : (
              <p className="cu-muted">Chọn gói để xem giá tham khảo.</p>
            )}
            <p className="cu-dashed">
              Studio xác nhận giá và giờ trong chat, rồi tạo booking để bạn đặt cọc 30%.
            </p>
          </aside>
        </div>
      </AsyncView>
      {threadClosed && (
        <p className="cu-context">
          <Link to="/yeu-cau">Gửi yêu cầu không gắn với cuộc trò chuyện này</Link>
        </p>
      )}
    </div>
  );
}
