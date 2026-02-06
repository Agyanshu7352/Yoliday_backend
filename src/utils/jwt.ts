import jwt from 'jsonwebtoken';
import config from '../config';
import { AuthPayload, UserRole } from '../types';

export const generateToken = (userId: number, role: UserRole): string => {
  const payload: AuthPayload = { userId, role };
  
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: '7d',
  });
};

export const verifyToken = (token: string): AuthPayload => {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthPayload;
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};