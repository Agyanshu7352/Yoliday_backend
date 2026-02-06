import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { errors, sendError } from '../utils/errors';
import { UserRole } from '../types';

// Middleware to require authentication
export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, errors.unauthorized());
      return;
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);

    req.user = payload;
    next();
  } catch (error) {
    sendError(res, errors.unauthorized());
  }
};

// Middleware to require specific roles
export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, errors.unauthorized());
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(
        res,
        errors.forbidden(
          `This action requires one of the following roles: ${allowedRoles.join(', ')}`
        )
      );
      return;
    }

    next();
  };
};

// Middleware to check if user is owner or admin
export const requireOwnerOrAdmin = (getOwnerId: (req: Request) => number) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, errors.unauthorized());
      return;
    }

    const ownerId = getOwnerId(req);
    const isOwner = req.user.userId === ownerId;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      sendError(
        res,
        errors.forbidden('You can only modify your own resources')
      );
      return;
    }

    next();
  };
};