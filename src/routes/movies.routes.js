import { Router } from 'express';
import { list, detail } from '../controllers/movies.controller.js';
const router = Router();
router.get('/', list);
router.get('/:slug', detail);
export default router;
