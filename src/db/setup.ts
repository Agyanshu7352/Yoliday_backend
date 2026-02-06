import { connectDB, setupDatabase, db } from "./index";
import bcrypt from "bcryptjs";

async function seedDatabase() {
  try {
    await connectDB();
    await setupDatabase();

    // hash password
    const adminPassword = await bcrypt.hash("admin123", 10);

    // check if admin exists
    const existing = await db.get(
      "SELECT * FROM users WHERE email = ?",
      ["admin@example.com"]
    );

    if (!existing) {
      await db.run(
        `INSERT INTO users (email, password_hash, role)
         VALUES (?, ?, ?)`,
        ["admin@example.com", adminPassword, "admin"]
      );

      console.log("✅ Admin created");
      console.log("email: admin@example.com");
      console.log("password: admin123");
    } else {
      console.log("ℹ️ Admin already exists");
    }

    console.log("✅ Database ready");
    process.exit(0);

  } catch (error) {
    console.error("❌ Seed error:", error);
    process.exit(1);
  }
}

seedDatabase();
