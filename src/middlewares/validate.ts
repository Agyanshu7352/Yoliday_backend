import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { errors, sendError } from '../utils/errors';

export const validate = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = result.error.errors.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      sendError(res, errors.validation(details));
      return;
    }

    req.body = result.data;
    next();
  };
};

export const validateQuery = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const details = result.error.errors.map(
        (err) => `${err.path.join('.')}: ${err.message}`
      );
      sendError(res, errors.validation(details));
      return;
    }

    req.query = result.data;
    next();
  };
};