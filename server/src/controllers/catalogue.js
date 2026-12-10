// Shapes the answers of docs/api/catalogue.md. The catalogue is public: no token is read, and an
// Authorization header, valid or not, is ignored. The contract defines no parameters and no 400; the
// mock-only `?mode=` changes nothing here.
import * as service from '../services/catalogue.js';

/** GET /api/catalogue */
export async function getCatalogue(req, res) {
  res.json(await service.getCatalogue({ db: req.app.locals.db }));
}

/** GET /api/catalogue/packages/{packageId} */
export async function getPackage(req, res) {
  const pkg = await service.getPackage({ db: req.app.locals.db }, req.params.packageId);
  res.json({ package: pkg });
}
