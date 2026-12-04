// The catalogue of mock/data/studio.json, copied to data/catalogue.json.
import { readFile } from 'node:fs/promises';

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
  for (const [i, s] of data.services.entries()) {
    await client.query(
      `INSERT INTO services (id, name, description, cover_url, cover_alt, position)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [s.serviceId, s.name, s.description, s.cover.url, s.cover.alt, i],
    );
  }
  for (const [i, e] of data.extras.entries()) {
    await client.query('INSERT INTO extras (name, description, position) VALUES ($1, $2, $3)', [
      e.name,
      e.description,
      i,
    ]);
  }
  for (const [i, p] of data.packages.entries()) {
    await client.query(
      `INSERT INTO packages (id, service_id, name, shoot_type, pricing, price, headcount_min,
         headcount_max, duration_minutes, edited_photos, includes_makeup, description, highlights,
         cover_url, cover_alt, position)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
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
      ],
    );
    for (const [j, name] of p.extras.entries()) {
      await client.query(
        'INSERT INTO package_extras (package_id, extra_name, position) VALUES ($1, $2, $3)',
        [p.packageId, name, j],
      );
    }
    for (const [j, photo] of p.samples.entries()) {
      await client.query(
        'INSERT INTO package_samples (package_id, position, url, alt) VALUES ($1, $2, $3, $4)',
        [p.packageId, j, photo.url, photo.alt],
      );
    }
  }
  for (const [i, r] of data.reviews.entries()) {
    await client.query(
      'INSERT INTO reviews (id, service_id, author_name, text, position) VALUES ($1, $2, $3, $4, $5)',
      [r.reviewId, r.serviceId, r.authorName, r.text, i],
    );
  }
}
