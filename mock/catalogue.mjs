// catalogue.md: the public catalogue. Read only; built from studio.json on every request.
// studio.json -> packages is the one list of packages for Admin and customer, so this
// module never keeps a price list of its own. A seed that lacks a field the contract
// needs throws, and the server answers 500 INTERNAL instead of a made-up value.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiError, data, isObject } from './schedule.mjs';

const PHOTO_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public', 'catalogue');
const PHOTO_PATH = /^\/catalogue\/([a-z0-9-]+\.jpg)$/;
const SERVICE_ID = /^svc-[a-z0-9-]+$/;
const PACKAGE_ID = /^pkg-[a-z0-9-]+$/;
const PRICINGS = ['fixed', 'perPerson'];

class SeedError extends Error {}

function need(condition, where, what) {
  if (!condition) throw new SeedError(`catalogue seed: ${where} ${what}`);
}

const text = (value) => typeof value === 'string' && value.trim() !== '';
const count = (value) => Number.isInteger(value) && value > 0;

function list(studio, key) {
  need(Array.isArray(studio?.[key]), `studio.json -> ${key}`, 'is missing or not a list');
  return studio[key];
}

function photo(value, where) {
  need(isObject(value), where, 'is not a photo object');
  const match = PHOTO_PATH.exec(value.url ?? '');
  need(match, `${where}.url`, 'is not /catalogue/<name>.jpg');
  need(fs.existsSync(path.join(PHOTO_DIR, match[1])), `${where}.url`, 'names a missing file');
  need(text(value.alt), `${where}.alt`, 'is empty');
  return { url: value.url, alt: value.alt };
}

function headcountLimits(pkg, where) {
  if (pkg.pricing === 'fixed') {
    need(pkg.headcountLimits === null, `${where}.headcountLimits`, 'must be null for fixed');
    return null;
  }
  const limits = pkg.headcountLimits;
  need(isObject(limits), `${where}.headcountLimits`, 'must be { min, max } for perPerson');
  need(count(limits.min) && count(limits.max) && limits.min <= limits.max, where, 'has bad limits');
  return { min: limits.min, max: limits.max };
}

// Checks the whole seed and returns the four lists in the contract's order.
function catalogue(studio) {
  const services = list(studio, 'services').map((s, n) => {
    const where = `services[${n}]`;
    need(SERVICE_ID.test(s?.serviceId ?? ''), `${where}.serviceId`, 'is not svc-…');
    need(text(s.name) && text(s.description), where, 'needs name and description');
    return {
      serviceId: s.serviceId,
      name: s.name,
      description: s.description,
      cover: photo(s.cover, `${where}.cover`),
    };
  });
  const serviceOrder = new Map(services.map((s, n) => [s.serviceId, n]));
  need(serviceOrder.size === services.length, 'services', 'repeat a serviceId');

  const extras = list(studio, 'extras').map((e, n) => {
    need(text(e?.name) && text(e.description), `extras[${n}]`, 'needs name and description');
    return { name: e.name, description: e.description };
  });
  const extraOrder = new Map(extras.map((e, n) => [e.name, n]));
  need(extraOrder.size === extras.length, 'extras', 'repeat a name');

  const reviews = list(studio, 'reviews').map((r, n) => {
    const where = `reviews[${n}]`;
    need(
      text(r?.reviewId) && serviceOrder.has(r.serviceId),
      where,
      'needs reviewId and a known serviceId',
    );
    need(text(r.authorName) && text(r.text), where, 'needs authorName and text');
    return { reviewId: r.reviewId, serviceId: r.serviceId, authorName: r.authorName, text: r.text };
  });

  const packages = list(studio, 'packages').map((p, n) => {
    const where = `packages[${n}] (${p?.packageId})`;
    need(PACKAGE_ID.test(p?.packageId ?? ''), `${where}.packageId`, 'is not pkg-…');
    need(serviceOrder.has(p.serviceId), `${where}.serviceId`, 'is not a known service');
    need(text(p.name) && text(p.shootType), where, 'needs name and shootType');
    need(PRICINGS.includes(p.pricing), `${where}.pricing`, 'is not fixed or perPerson');
    need(count(p.price), `${where}.price`, 'is not a positive integer of đồng');
    need(count(p.durationMinutes), `${where}.durationMinutes`, 'is not a positive integer');
    need(count(p.editedPhotos), `${where}.editedPhotos`, 'is not a positive integer');
    need(text(p.description), `${where}.description`, 'is empty');
    need(
      Array.isArray(p.highlights) && p.highlights.every(text),
      `${where}.highlights`,
      'is not a list of text',
    );
    need(
      Array.isArray(p.extras) && p.extras.every((e) => extraOrder.has(e)),
      `${where}.extras`,
      'names an unknown extra',
    );
    need(Array.isArray(p.samples), `${where}.samples`, 'is not a list');
    const summary = {
      packageId: p.packageId,
      serviceId: p.serviceId,
      name: p.name,
      shootType: p.shootType,
      pricing: p.pricing,
      price: p.price,
      headcountLimits: headcountLimits(p, where),
      durationMinutes: p.durationMinutes,
      editedPhotos: p.editedPhotos,
      cover: photo(p.cover, `${where}.cover`),
    };
    const detail = {
      description: p.description,
      highlights: [...p.highlights],
      extras: [...new Set(p.extras)].sort((a, b) => extraOrder.get(a) - extraOrder.get(b)),
      samples: p.samples.map((s, i) => photo(s, `${where}.samples[${i}]`)),
    };
    return { summary, detail, seedIndex: n };
  });
  need(
    new Set(packages.map((p) => p.summary.packageId)).size === packages.length,
    'packages',
    'repeat a packageId',
  );
  // In the order of their service, then in seed order.
  packages.sort(
    (a, b) =>
      serviceOrder.get(a.summary.serviceId) - serviceOrder.get(b.summary.serviceId) ||
      a.seedIndex - b.seedIndex,
  );

  // fromPrice: the lowest price of the service's packages (PO 14), with its pricing model.
  for (const service of services) {
    const own = packages
      .filter((p) => p.summary.serviceId === service.serviceId)
      .map((p) => p.summary);
    need(own.length > 0, `service ${service.serviceId}`, 'has no package');
    need(
      own.every((p) => p.pricing === own[0].pricing),
      `service ${service.serviceId}`,
      'mixes pricing models',
    );
    const lowest = own.reduce((min, p) => (p.price < min.price ? p : min));
    service.fromPrice = { amount: lowest.price, pricing: lowest.pricing };
  }

  return { services, packages, extras, reviews };
}

// Keep the contract's field order: fromPrice comes before cover.
const serviceBody = ({ serviceId, name, description, fromPrice, cover }) => ({
  serviceId,
  name,
  description,
  fromPrice,
  cover,
});

export function catalogueBody(studio) {
  const { services, packages, extras, reviews } = catalogue(studio);
  return {
    services: services.map(serviceBody),
    packages: packages.map((p) => p.summary),
    extras,
    reviews,
  };
}

export function packageAnswer(studio, packageId) {
  // An unknown ID is a 404 whatever the state of the rest of the seed.
  if (!(studio?.packages ?? []).some((p) => p?.packageId === packageId)) {
    return apiError(404, 'NOT_FOUND', 'Không tìm thấy gói chụp này.');
  }
  const { services, packages, extras, reviews } = catalogue(studio);
  const found = packages.find((p) => p.summary.packageId === packageId);
  const { summary, detail } = found;
  const extraByName = new Map(extras.map((e) => [e.name, e]));
  return {
    status: 200,
    body: {
      package: {
        packageId: summary.packageId,
        serviceId: summary.serviceId,
        serviceName: services.find((s) => s.serviceId === summary.serviceId).name,
        name: summary.name,
        shootType: summary.shootType,
        pricing: summary.pricing,
        price: summary.price,
        headcountLimits: summary.headcountLimits,
        durationMinutes: summary.durationMinutes,
        editedPhotos: summary.editedPhotos,
        cover: summary.cover,
        description: detail.description,
        highlights: detail.highlights,
        extras: detail.extras.map((name) => extraByName.get(name)),
        samples: detail.samples,
        reviews: reviews.filter((r) => r.serviceId === summary.serviceId),
      },
    },
  };
}

// The server answers 500 INTERNAL for any throw; the log line says what the seed lacks.
function logged(answer) {
  try {
    return answer();
  } catch (error) {
    if (error instanceof SeedError) console.error(error.message);
    throw error;
  }
}

// Both endpoints are public: roles null, so the server never reads the token.
export const catalogueRoutes = [
  {
    method: 'GET',
    path: '/api/catalogue',
    roles: null,
    handler: () => logged(() => ({ status: 200, body: catalogueBody(data.studio) })),
  },
  {
    method: 'GET',
    path: '/api/catalogue/packages/:packageId',
    roles: null,
    handler: ({ params }) => logged(() => packageAnswer(data.studio, params.packageId)),
  },
];

// GET or HEAD /catalogue/<name>.jpg: a file of mock/public/catalogue, nothing else.
// Returns null for any other path, so the API routes handle it.
export function cataloguePhoto(method, pathname) {
  const match = PHOTO_PATH.exec(pathname);
  if (!match || (method !== 'GET' && method !== 'HEAD')) return null;
  let bytes;
  try {
    bytes = fs.readFileSync(path.join(PHOTO_DIR, match[1]));
  } catch {
    return null;
  }
  return {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': bytes.length,
      'X-Content-Type-Options': 'nosniff',
    },
    body: method === 'HEAD' ? null : bytes,
  };
}
