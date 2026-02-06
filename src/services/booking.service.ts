import { db } from "../db";
import { Booking } from "../types";
import { errors } from "../utils/errors";
import { CreateBookingInput } from "../validators";

export class BookingService {

  async create(
    experienceId: number,
    userId: number,
    data: CreateBookingInput
  ): Promise<{ id: number }> {

    // check experience exists
    const experience = await db.get(
      "SELECT * FROM experiences WHERE id = ?",
      [experienceId]
    );

    if (!experience) {
      throw errors.notFound("Experience");
    }

    // must be published
    if (experience.status !== "published") {
      throw errors.forbidden("Cannot book unpublished experience");
    }

    // host cannot book own
    if (experience.created_by === userId) {
      throw errors.forbidden("Hosts cannot book their own experiences");
    }

    // duplicate booking check
    const existing = await db.get(
      `SELECT id FROM bookings 
       WHERE user_id=? AND experience_id=? AND status='confirmed'`,
      [userId, experienceId]
    );

    if (existing) {
      throw errors.conflict(
        "You already have a confirmed booking for this experience"
      );
    }

    // create booking
    const result = await db.run(
      `INSERT INTO bookings (experience_id, user_id, seats, status)
       VALUES (?, ?, ?, 'confirmed')`,
      [experienceId, userId, data.seats]
    );

    return {
      id: result.lastID,
    };
  }

  async getUserBookings(userId: number): Promise<Booking[]> {
    const rows = await db.all(
      "SELECT * FROM bookings WHERE user_id=? ORDER BY created_at DESC",
      [userId]
    );

    return rows as Booking[];
  }
}
