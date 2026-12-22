import { Router } from 'express';
import { create, confirmDemo, cancelDemo, mine } from '../controllers/bookings.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();
router.get('/mine', requireAuth, mine);
router.post('/', optionalAuth, create);
router.post('/:id/pay-demo', confirmDemo);
router.post('/:id/cancel-demo', cancelDemo);
export default router;
