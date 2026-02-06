import { Router, Request, Response } from 'express';
import { db } from '../db';

const router = Router();

// GET /health - Health check with DB connectivity
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    // Check database connectivity
    await db.get('SELECT 1');
    
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: 'connected',
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;