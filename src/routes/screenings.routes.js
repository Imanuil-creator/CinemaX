import { Router } from 'express';
import { detail } from '../controllers/screenings.controller.js';
const router = Router();
router.get('/:id', detail);
export default router;
