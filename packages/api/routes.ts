
import { Router } from 'express';
import { createDriversRouter } from './contexts/driver-context/infra/routes/driver.routes';

const router = Router();

router.use('/drivers', createDriversRouter());

export default router;
