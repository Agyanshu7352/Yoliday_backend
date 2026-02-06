export type UserRole = 'admin' | 'host' | 'user';
export type ExperienceStatus = 'draft' | 'published' | 'blocked';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface User {
  id: number;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

export interface Experience {
  id: number;
  title: string;
  description: string;
  location: string;
  price: number;
  start_time: Date;
  created_by: number;
  status: ExperienceStatus;
  created_at: Date;
}

export interface Booking {
  id: number;
  experience_id: number;
  user_id: number;
  seats: number;
  status: BookingStatus;
  created_at: Date;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details: string[];
  };
}

export interface AuthPayload {
  userId: number;
  role: UserRole;
}

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}