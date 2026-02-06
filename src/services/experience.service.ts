import { db } from "../db";
import { Experience, ExperienceStatus } from "../types";
import { errors } from "../utils/errors";
import { CreateExperienceInput, ListExperiencesQuery } from "../validators";

export class ExperienceService {

  async create(
    data: CreateExperienceInput,
    createdBy: number
  ): Promise<{ id: number; status: ExperienceStatus }> {

    const result = await db.run(
      `INSERT INTO experiences 
      (title, description, location, price, start_time, created_by, status)
      VALUES (?, ?, ?, ?, ?, ?, 'draft')`,
      [
        data.title,
        data.description,
        data.location,
        data.price,
        data.start_time,
        createdBy
      ]
    );

    return {
      id: result.lastID,
      status: "draft",
    };
  }

  async getById(id: number): Promise<Experience | null> {
    const experience = await db.get(
      "SELECT * FROM experiences WHERE id = ?",
      [id]
    );

    return experience || null;
  }

  async publish(id: number, userId: number, userRole: string): Promise<void> {
    const experience = await this.getById(id);

    if (!experience) {
      throw errors.notFound("Experience");
    }

    
    if (experience.created_by !== userId && userRole !== "admin") {
      throw errors.forbidden("You can only publish your own experiences");
    }

    await db.run(
      "UPDATE experiences SET status = ? WHERE id = ?",
      ["published", id]
    );
  }

  async block(id: number): Promise<void> {
    const experience = await this.getById(id);

    if (!experience) {
      throw errors.notFound("Experience");
    }

    await db.run(
      "UPDATE experiences SET status = ? WHERE id = ?",
      ["blocked", id]
    );
  }

  async list(queryParams: ListExperiencesQuery): Promise<{
    data: Experience[];
    pagination: { page: number; limit: number; total: number };
  }> {

    let sql = `SELECT * FROM experiences WHERE status='published'`;
    const params: any[] = [];

    if (queryParams.location) {
      sql += ` AND location=?`;
      params.push(queryParams.location);
    }

    if (queryParams.from) {
      sql += ` AND start_time >= ?`;
      params.push(queryParams.from);
    }

    if (queryParams.to) {
      sql += ` AND start_time <= ?`;
      params.push(queryParams.to);
    }

    sql += ` ORDER BY start_time ${
      queryParams.sort === "desc" ? "DESC" : "ASC"
    }`;

    
    const page = Number(queryParams.page) || 1;
    const limit = Number(queryParams.limit) || 10;
    const offset = (page - 1) * limit;

 
    const countRow = await db.get(
      `SELECT COUNT(*) as count FROM (${sql})`,
      params
    );
    const total = countRow.count;

    sql += ` LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const rows = await db.all(sql, params);

    return {
      data: rows as Experience[],
      pagination: { page, limit, total },
    };
  }
}
