import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { portfolioController } from './portfolio.controller';

const router = Router();
const studentAuth = [authenticate, authorize('STUDENT')];
const adminAuth = [authenticate, authorize('ADMIN', 'SUPER_ADMIN')];

router.get('/my', ...studentAuth, portfolioController.listMine);
router.post('/', ...studentAuth, portfolioController.create);
router.put('/:id', ...studentAuth, portfolioController.updateMine);
router.delete('/:id', ...studentAuth, portfolioController.deleteMine);

router.get('/admin', ...adminAuth, portfolioController.listAdmin);
router.put('/admin/:id', ...adminAuth, portfolioController.updateAdmin);
router.delete('/admin/:id', ...adminAuth, portfolioController.deleteAdmin);

export default router;
