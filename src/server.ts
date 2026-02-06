import app from "./app";
import config from "./config";
import { connectDB, setupDatabase } from "./db";

const PORT = config.port;

const startServer = async () => {
  try {
   
    await connectDB();
    console.log("💾 Database connected");

    
    await setupDatabase();
    console.log("📦 Tables ready");

 
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`💾 Database: SQLite`);
    });

  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();


process.on("SIGTERM", () => {
  console.log("SIGTERM received. Closing server.");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("SIGINT received. Closing server.");
  process.exit(0);
});
