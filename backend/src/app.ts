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

  const allowedOrigins = new Set(env.corsOrigins);
  if (process.env.VERCEL_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowedOrigins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  app.use(
    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.has('*') ||
          allowedOrigins.has(origin) ||
          (process.env.VERCEL === '1' && origin.endsWith('.vercel.app'))
        ) {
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
