import sqlite3 from "sqlite3";
import { open, Database } from "sqlite";
import config from "../config";

let db: Database;

// connect database
export const connectDB = async (): Promise<void> => {
  db = await open({
    filename: config.databaseUrl || "database.sqlite",
    driver: sqlite3.Database,
  });

  // enable foreign keys
  await db.exec("PRAGMA foreign_keys = ON");

};

// create tables
export const setupDatabase = async (): Promise<void> => {
  // users table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','host','user')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // experiences table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS experiences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      location TEXT NOT NULL,
      price INTEGER NOT NULL CHECK(price >= 0),
      start_time DATETIME NOT NULL,
      created_by INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','blocked')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // bookings table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      experience_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      seats INTEGER NOT NULL CHECK(seats >= 1),
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (experience_id) REFERENCES experiences(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // indexes
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_experiences_location_time 
    ON experiences(location, start_time);
  `);

  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_bookings_user_experience 
    ON bookings(user_id, experience_id);
  `);

  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_experiences_status 
    ON experiences(status);
  `);

  await db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_confirmed_booking 
    ON bookings(user_id, experience_id) 
    WHERE status = 'confirmed';
  `);

  console.log("✅ Database tables and indexes created");
};

export { db };
