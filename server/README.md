# server/

The PA#4 Express back end, serving the same contract as the mock on the port in `PORT` (3001 by default).

Planned layout:

```
src/
  app.js            Express app (exported for tests)
  index.js          listen on PORT (3001)
  routes/           one router per resource in docs/api/
  controllers/      parse request, call service, shape response
  services/         business rules R1–R9 (clash check, payments, gallery…)
  repositories/     SQL only, parameterised
  middleware/       auth (JWT), requireRole, error handler (one error shape)
db/
  schema.sql
  seed.js           recreates GS-1024 and the demo accounts
test/               node:test — contract examples + failure case of each rule
.env.example        PORT, JWT_SECRET, SMTP_* (copy to .env, never commit .env)
```
