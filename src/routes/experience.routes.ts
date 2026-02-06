import { Router, Request, Response } from 'express';
import { ExperienceService } from '../services/experience.service';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate, validateQuery } from '../middlewares/validate';
import {
  createExperienceSchema,
  listExperiencesSchema,
} from '../validators';
import { sendError } from '../utils/errors';

const router = Router();
const experienceService = new ExperienceService();

// GET /experiences - Public listing of published experiences
router.get(
  '/',
  validateQuery(listExperiencesSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await experienceService.list(req.query as any);
      res.status(200).json(result);
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

// POST /experiences - Create experience (host or admin only)
router.post(
  '/',
  requireAuth,
  requireRole('host', 'admin'),
  validate(createExperienceSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await experienceService.create(req.body, req.user!.userId);
      res.status(201).json(result);
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

// PATCH /experiences/:id/publish - Publish experience (owner or admin)
router.patch(
  '/:id/publish',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const experienceId = parseInt(req.params.id, 10);
      await experienceService.publish(
        experienceId,
        req.user!.userId,
        req.user!.role
      );
      res.status(200).json({ message: 'Experience published successfully' });
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

// PATCH /experiences/:id/block - Block experience (admin only)
router.patch(
  '/:id/block',
  requireAuth,
  requireRole('admin'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const experienceId = parseInt(req.params.id, 10);
      await experienceService.block(experienceId);
      res.status(200).json({ message: 'Experience blocked successfully' });
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

export default router;