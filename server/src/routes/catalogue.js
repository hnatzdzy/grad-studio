// docs/api/catalogue.md: public, so no requireAuth here.
import express from 'express';
import * as controller from '../controllers/catalogue.js';

export const catalogueRouter = express.Router();

catalogueRouter.get('/', controller.getCatalogue);
catalogueRouter.get('/packages/:packageId', controller.getPackage);
