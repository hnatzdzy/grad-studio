export async function beginChallenge(db, nonce) {
  await db.query('DELETE FROM google_login_challenges WHERE expires_at<=clock_timestamp()');
  await db.query(
    "INSERT INTO google_login_challenges VALUES ($1,clock_timestamp()+interval '10 minutes')",
    [nonce],
  );
}
export async function claim(db, nonce) {
  return (
    (
      await db.query(
        'SELECT nonce FROM google_login_challenges WHERE nonce=$1 AND expires_at>clock_timestamp() FOR UPDATE',
        [nonce],
      )
    ).rowCount === 1
  );
}
export async function consume(db, nonce) {
  await db.query('DELETE FROM google_login_challenges WHERE nonce=$1', [nonce]);
}
export async function customerFor(db, sub, email) {
  const { rows } = await db.query(
    `SELECT id,role,status,name,password_hash,google_subject FROM users
 WHERE google_subject=$1 OR email=$2 ORDER BY (google_subject=$1) DESC NULLS LAST LIMIT 1 FOR UPDATE`,
    [sub, email],
  );
  return rows[0];
}
export async function link(db, id, sub) {
  await db.query('UPDATE users SET google_subject=$1 WHERE id=$2', [sub, id]);
}
