import express from 'express';
import { createBetterAuthExpressMiddleware, ensureEnvSuperAdmin } from './auth.ts';
import { initializeDatabase } from './db.ts';
import { createApiRouter, registerSeoRoutes } from './routes.ts';
import { ensureInstitutionalSeed } from './seed-institutional.ts';

export async function createServerApp(): Promise<express.Application> {
  await initializeDatabase();
  await ensureInstitutionalSeed();
  await ensureEnvSuperAdmin();

  const app = express();
  app.set('trust proxy', 1);

  // Better Auth must handle its requests before express.json() parses the body.
  const authMiddleware = await createBetterAuthExpressMiddleware();
  app.all('/api/auth/*', (req, res, next) => {
    if (
      req.path === '/api/auth/me' ||
      req.path === '/api/auth/current-session' ||
      req.path === '/api/auth/register-student' ||
      req.path === '/api/auth/portal-login'
    ) {
      next();
      return;
    }
    void authMiddleware(req, res);
  });

  app.use(express.json({ limit: '12mb' }));
  app.use('/api', createApiRouter());
  registerSeoRoutes(app);
  registerSeoRoutes(app, '/api/_seo');

  return app;
}
