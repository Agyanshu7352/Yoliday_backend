import { Response } from 'express';
import { ErrorResponse } from '../types';

export class AppError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number,
    public details: string[] = []
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const sendError = (res: Response, error: any): void => {
  console.error("🔥 Error:", error);


  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    });
    return;
  }

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: error?.message || "Something went wrong",
      details: [],
    },
  });
};

// Predefined errors
export const errors = {
  validation: (details: string[]) =>
    new AppError('VALIDATION_ERROR', 'Validation failed', 400, details),
  
  unauthorized: () =>
    new AppError('UNAUTHORIZED', 'Authentication required', 401),
  
  invalidCredentials: () =>
    new AppError('INVALID_CREDENTIALS', 'Invalid email or password', 401),
  
  forbidden: (message = 'You do not have permission to perform this action') =>
    new AppError('FORBIDDEN', message, 403),
  
  notFound: (resource = 'Resource') =>
    new AppError('NOT_FOUND', `${resource} not found`, 404),
  
  conflict: (message: string) =>
    new AppError('CONFLICT', message, 409),
  
  internal: (message = 'Internal server error') =>
    new AppError('INTERNAL_ERROR', message, 500),
};