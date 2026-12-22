import { Router } from 'express';
import { cinemas, cities } from '../controllers/cinemas.controller.js';
const router = Router();
router.get('/', cinemas);
router.get('/cities', cities);
export default router;
