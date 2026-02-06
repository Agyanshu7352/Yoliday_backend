import bcrypt from "bcryptjs";
import { db } from "../db";
import { UserRole } from "../types";
import { errors } from "../utils/errors";
import { generateToken } from "../utils/jwt";

export class AuthService {

  async signup(
    email: string,
    password: string,
    role: UserRole
  ): Promise<{ token: string; user: { id: number; role: UserRole } }> {

    
    const existingUser = await db.get(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existingUser) {
      throw errors.conflict("User with this email already exists");
    }

    
    const password_hash = await bcrypt.hash(password, 10);

    
    const result = await db.run(
      "INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)",
      [email, password_hash, role]
    );

    const userId = result.lastID;

    
    const token = generateToken(userId, role);

    return {
      token,
      user: {
        id: userId,
        role,
      },
    };
  }

  async login(
    email: string,
    password: string
  ): Promise<{ token: string; user: { id: number; role: UserRole } }> {

    const user = await db.get(
      "SELECT id, password_hash, role FROM users WHERE email = ?",
      [email]
    );

    if (!user) {
      throw errors.invalidCredentials();
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      throw errors.invalidCredentials();
    }

    const token = generateToken(user.id, user.role);

    return {
      token,
      user: {
        id: user.id,
        role: user.role,
      },
    };
  }
}
