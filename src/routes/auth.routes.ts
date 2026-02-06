import { Router, Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { validate } from '../middlewares/validate';
import { signupSchema, loginSchema } from '../validators';
import { sendError } from '../utils/errors';

const router = Router();
const authService = new AuthService();

// POST /auth/signup
router.post(
  '/signup',
  validate(signupSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password, role } = req.body;
      const result = await authService.signup(email, password, role);
      res.status(201).json(result);
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

// POST /auth/login
router.post(
  '/login',
  validate(loginSchema),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      res.status(200).json(result);
    } catch (error: any) {
      sendError(res, error);
    }
  }
);

export default router;