import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { adminList, create, update, remove } from '../controllers/movies.controller.js';

const router = Router();
router.use(requireAdmin);
router.get('/movies', adminList);
router.post('/movies', create);
router.put('/movies/:id', update);
router.delete('/movies/:id', remove);
export default router;
