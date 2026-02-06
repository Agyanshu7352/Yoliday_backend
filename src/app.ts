import express, { Application } from 'express';
import cors from 'cors';
import { requestLogger } from './middlewares/logger';
import {db} from './db';

// Routes
import authRoutes from './routes/auth.routes';
import experienceRoutes from './routes/experience.routes';
import bookingRoutes from './routes/booking.routes';
import healthRoutes from './routes/health.routes';

const app: Application = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Routes
app.use('/health', healthRoutes);
app.use('/auth', authRoutes);
app.use('/experiences', experienceRoutes);
app.use('/experiences', bookingRoutes);



app.use('*', (req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found',
      details: [],
    },
  });
});

export default app;
