// The catalogue of mock/data/studio.json, copied to data/catalogue.json.
import { readFile } from 'node:fs/promises';
import { insertMany } from './bulk.js';

/** Deletes the rows this file adds. @param {import('pg').PoolClient} client */
export async function remove(client) {
  await client.query('DELETE FROM reviews');
  await client.query('DELETE FROM package_samples');
  await client.query('DELETE FROM package_extras');
  await client.query('DELETE FROM packages');
  await client.query('DELETE FROM extras');
  await client.query('DELETE FROM services');
}

const data = JSON.parse(await readFile(new URL('./data/catalogue.json', import.meta.url), 'utf8'));

/** @param {import('pg').PoolClient} client */
export async function insert(client) {
  await insertMany(
    client,
    'services',
    ['id', 'name', 'description', 'cover_url', 'cover_alt', 'position'],
    data.services.map((s, i) => [s.serviceId, s.name, s.description, s.cover.url, s.cover.alt, i]),
  );
  await insertMany(
    client,
    'extras',
    ['name', 'description', 'position'],
    data.extras.map((e, i) => [e.name, e.description, i]),
  );
  await insertMany(
    client,
    'packages',
    [
      'id',
      'service_id',
      'name',
      'shoot_type',
      'pricing',
      'price',
      'headcount_min',
      'headcount_max',
      'duration_minutes',
      'edited_photos',
      'includes_makeup',
      'description',
      'highlights',
      'cover_url',
      'cover_alt',
      'position',
    ],
    data.packages.map((p, i) => [
      p.packageId,
      p.serviceId,
      p.name,
      p.shootType,
      p.pricing,
      p.price,
      p.headcountLimits?.min ?? null,
      p.headcountLimits?.max ?? null,
      p.durationMinutes,
      p.editedPhotos,
      p.includesMakeup,
      p.description,
      p.highlights,
      p.cover.url,
      p.cover.alt,
      i,
    ]),
  );
  await insertMany(
    client,
    'package_extras',
    ['package_id', 'extra_name', 'position'],
    data.packages.flatMap((p) => p.extras.map((name, j) => [p.packageId, name, j])),
  );
  await insertMany(
    client,
    'package_samples',
    ['package_id', 'position', 'url', 'alt'],
    data.packages.flatMap((p) =>
      p.samples.map((photo, j) => [p.packageId, j, photo.url, photo.alt]),
    ),
  );
  await insertMany(
    client,
    'reviews',
    ['id', 'service_id', 'author_name', 'text', 'position'],
    data.reviews.map((r, i) => [r.reviewId, r.serviceId, r.authorName, r.text, i]),
  );
}
