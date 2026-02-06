import { Router, Request, Response } from 'express';
import { BookingService } from '../services/booking.service';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { createBookingSchema } from '../validators';
import { sendError } from '../utils/errors';

const router = Router();
const bookingService = new BookingService();

// POST /experiences/:id/book - Book an experience (user or admin only)
router.post(
  '/:id/book',
  requireAuth,
  requireRole('user', 'admin'),
  validate(createBookingSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const experienceId = parseInt(req.params.id, 10);
      const result = await bookingService.create(
        experienceId,
        req.user!.userId,
        req.body
      );
      res.status(201).json(result);
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

// GET /bookings/my - Get current user's bookings
router.get(
  '/my',
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const bookings = await bookingService.getUserBookings(req.user!.userId);
      res.status(200).json({ data: bookings });
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

export default router;