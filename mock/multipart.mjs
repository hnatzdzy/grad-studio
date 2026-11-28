// multipart/form-data for the preview upload (staff-jobs.md). Node built-ins only.
// Works on the raw bytes: a part's content is a slice of the body, never decoded as text,
// so a JPEG or PNG keeps every byte (CR, LF and `--` inside the file included).

const CRLF = Buffer.from('\r\n');
const HEADER_END = Buffer.from('\r\n\r\n');

// The boundary of a `multipart/form-data` Content-Type, or null when the header is not one.
// RFC 2046: 1 to 70 characters, quoted or not.
export function boundaryOf(contentType) {
  if (typeof contentType !== 'string') return null;
  const [type, ...params] = contentType.split(';');
  if (type.trim().toLowerCase() !== 'multipart/form-data') return null;
  for (const param of params) {
    const eq = param.indexOf('=');
    if (eq < 0 || param.slice(0, eq).trim().toLowerCase() !== 'boundary') continue;
    let value = param.slice(eq + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1);
    }
    return value.length >= 1 && value.length <= 70 ? value : null;
  }
  return null;
}

// `name` and `filename` of a Content-Disposition `form-data` header (quoted or token values).
function disposition(value) {
  const [kind, ...params] = value.split(';');
  if (kind.trim().toLowerCase() !== 'form-data') return null;
  const result = {};
  for (const param of params) {
    const m = /^\s*([A-Za-z*]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^\s;]*))\s*$/.exec(param);
    if (m) result[m[1].toLowerCase()] = m[2] !== undefined ? m[2].replace(/\\(.)/g, '$1') : m[3];
  }
  return typeof result.name === 'string' ? result : null;
}

// RFC 2046 § 5.1.1, on the bytes right after "--" boundary:
//   delimiter       := CRLF "--" boundary transport-padding CRLF   (another part follows)
//   close-delimiter := CRLF "--" boundary "--" transport-padding, then the end of the body
//                      or CRLF and an epilogue
// with transport-padding := *(SP / HTAB). Returns { kind: 'part' | 'close', next } where `next`
// is where the part's headers start, or null when these bytes make neither: then the
// "--" boundary text is part of the content, not a delimiter.
function delimiterAt(body, pos) {
  const close = body[pos] === 0x2d && body[pos + 1] === 0x2d;
  if (close) pos += 2;
  while (body[pos] === 0x20 || body[pos] === 0x09) pos++;
  if (close && pos === body.length) return { kind: 'close', next: pos };
  if (body[pos] !== 0x0d || body[pos + 1] !== 0x0a) return null;
  return { kind: close ? 'close' : 'part', next: pos + 2 };
}

// The next CRLF "--" boundary at or after `from` that really is a delimiter, or null.
function nextDelimiter(body, between, from) {
  for (let at = body.indexOf(between, from); at >= 0; at = body.indexOf(between, at + 1)) {
    const found = delimiterAt(body, at + between.length);
    if (found) return { at, ...found };
  }
  return null;
}

// The parts of a body: [{ name, filename (or null), contentType (or null), data: Buffer }],
// or null when the body is not well-formed multipart: no opening delimiter, no part, no real
// close delimiter, a part without headers or without a `form-data` name.
export function parseMultipart(body, boundary) {
  const dashBoundary = Buffer.from('--' + boundary);
  const between = Buffer.from('\r\n--' + boundary);
  // The first delimiter starts the body, or follows a preamble and its CRLF.
  let found = body.subarray(0, dashBoundary.length).equals(dashBoundary)
    ? delimiterAt(body, dashBoundary.length)
    : null;
  if (!found) found = nextDelimiter(body, between, 0);
  // At least one part (RFC 2046: a close delimiter cannot come first).
  if (!found || found.kind !== 'part') return null;
  const parts = [];
  for (;;) {
    const pos = found.next;
    const headerEnd = body.indexOf(HEADER_END, pos);
    if (headerEnd < 0) return null;
    const headers = {};
    for (const line of body.subarray(pos, headerEnd).toString('latin1').split('\r\n')) {
      const colon = line.indexOf(':');
      if (colon <= 0) return null;
      headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
    }
    const form = headers['content-disposition'] && disposition(headers['content-disposition']);
    if (!form) return null;
    const start = headerEnd + HEADER_END.length;
    // The content runs to the next real delimiter; a body without a real close is refused.
    const end = nextDelimiter(body, between, start);
    if (!end) return null;
    parts.push({
      name: form.name,
      filename: form.filename ?? null,
      contentType: headers['content-type'] ?? null,
      data: body.subarray(start, end.at),
    });
    if (end.kind === 'close') return parts;
    found = end;
  }
}
