// One multi-row INSERT for many seed rows. The seed ran one INSERT per row, and the tests seed again
// before almost every test, so those round trips were most of the time of `npm test`. The table and
// column names are fixed words of the seed files, checked below; every value is a parameter.

const NAME = /^[a-z_]+$/;

/**
 * @param {import('pg').PoolClient} client
 * @param {string} table
 * @param {string[]} columns
 * @param {unknown[][]} rows one array of values per row, in the order of `columns`
 * @param {string} [returning] a column to return for each inserted row, in the order of `rows`
 * @returns {Promise<unknown[]>} the returned values, or [] without `returning`
 */
export async function insertMany(client, table, columns, rows, returning) {
  if (![table, ...columns, ...(returning ? [returning] : [])].every((name) => NAME.test(name))) {
    throw new Error('seed: a table or column name is not a plain word');
  }
  if (rows.length === 0) return [];
  const values = [];
  const tuples = rows.map(
    (row) =>
      `(${row
        .map((value) => {
          values.push(value);
          return `$${values.length}`;
        })
        .join(', ')})`,
  );
  const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${tuples.join(', ')}`;
  const result = await client.query(returning ? `${sql} RETURNING ${returning}` : sql, values);
  return returning ? result.rows.map((row) => row[returning]) : [];
}
