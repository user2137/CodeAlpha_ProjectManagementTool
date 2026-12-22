import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import activityRoutes from './routes/activityRoutes';
import healthRoutes from './routes/healthRoutes';
import projectRoutes from './routes/projectRoutes';
import taskRoutes from './routes/taskRoutes';
import userRoutes from './routes/userRoutes';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '100kb' }));

  app.use('/api', healthRoutes);
  app.use('/api', userRoutes);
  app.use('/api', projectRoutes);
  app.use('/api', taskRoutes);
  app.use('/api', activityRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
