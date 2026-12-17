// docs/api/catalogue.md: the public catalogue of F1, built from the database on every request.
// Computed here, never stored: the fromPrice of a service, the serviceName of a package, its extra
// objects and the reviews of its service.
import { notFound } from '../errors.js';
import * as repository from '../repositories/catalogue.js';

const photo = (url, alt) => ({ url, alt });

/** *Package (summary)*: exactly the contract's fields. */
function packageSummary(row) {
  return {
    packageId: row.id,
    serviceId: row.service_id,
    name: row.name,
    shootType: row.shoot_type,
    pricing: row.pricing,
    price: row.price,
    headcountLimits:
      row.pricing === 'perPerson' ? { min: row.headcount_min, max: row.headcount_max } : null,
    durationMinutes: row.duration_minutes,
    includesMakeup: row.includes_makeup,
    editedPhotos: row.edited_photos,
    cover: photo(row.cover_url, row.cover_alt),
  };
}

const review = (row) => ({
  reviewId: row.id,
  serviceId: row.service_id,
  authorName: row.author_name,
  text: row.text,
});

/**
 * The lowest price among a service's packages, with the pricing model of that package
 * (*Service*, `fromPrice`). A service with no package has none; PO 14 says every service has one.
 * @param {Array<{ service_id: string, price: number, pricing: string }>} packages
 */
function fromPrices(packages) {
  const lowest = new Map();
  for (const p of packages) {
    const current = lowest.get(p.service_id);
    if (!current || p.price < current.amount) {
      lowest.set(p.service_id, { amount: p.price, pricing: p.pricing });
    }
  }
  return lowest;
}

/**
 * GET /api/catalogue
 * @param {{ db: import('pg').Pool }} ctx
 */
export async function getCatalogue({ db }) {
  const [services, packages, extras, reviews, hours] = await Promise.all([
    repository.listServices(db),
    repository.listPackages(db),
    repository.listExtras(db),
    repository.listReviews(db),
    repository.openingHours(db),
  ]);
  const lowest = fromPrices(packages);
  return {
    services: services.map((s) => ({
      serviceId: s.id,
      name: s.name,
      description: s.description,
      fromPrice: lowest.get(s.id) ?? null,
      cover: photo(s.cover_url, s.cover_alt),
    })),
    packages: packages.map(packageSummary),
    extras: extras.map(({ name, description }) => ({ name, description })),
    reviews: reviews.map(review),
    // Read-only, as saved in the settings: the hours the footer shows are the hours checked.
    openingHours: hours,
  };
}

/**
 * GET /api/catalogue/packages/{packageId}
 * @param {{ db: import('pg').Pool }} ctx
 * @param {string} packageId
 * @throws {import('../errors.js').AppError} 404 NOT_FOUND when no package has this ID
 */
export async function getPackage({ db }, packageId) {
  const row = await repository.findPackage(db, packageId);
  if (!row) throw notFound('Không tìm thấy gói chụp này.');
  const [extras, samples, reviews] = await Promise.all([
    repository.listPackageExtras(db, row.id),
    repository.listSamples(db, row.id),
    repository.listReviews(db, row.service_id),
  ]);
  return {
    ...packageSummary(row),
    serviceName: row.service_name,
    description: row.description,
    highlights: row.highlights,
    extras: extras.map(({ name, description }) => ({ name, description })),
    samples: samples.map((s) => photo(s.url, s.alt)),
    reviews: reviews.map(review),
  };
}
