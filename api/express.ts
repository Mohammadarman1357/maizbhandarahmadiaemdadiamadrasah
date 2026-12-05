
import type { Request, Response } from 'express';
import { createServerApp } from '../server/app.ts';

const dispatchPathParameter = '__vercel_dispatch';

let appPromise: ReturnType<typeof createServerApp> | undefined;

export default async function handler(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const requestUrl = new URL(
      req.url ?? '/',
      'http://vercel.internal',
    );

    const dispatchPath = requestUrl.searchParams.get(
      dispatchPathParameter,
    );

    if (dispatchPath !== null) {
      const pathSegments = dispatchPath
        .split('/')
        .filter(Boolean)
        .map((segment) => encodeURIComponent(segment));

      const originalPath =
        pathSegments.length === 0
          ? '/api'
          : `/api/${pathSegments.join('/')}`;

      requestUrl.searchParams.delete(dispatchPathParameter);

      req.url = `${originalPath}${requestUrl.search}`;
    }

    if (!appPromise) {
      appPromise = createServerApp().catch((error: unknown) => {
        appPromise = undefined;
        throw error;
      });
    }

    const app = await appPromise;

    app(req, res);
  } catch (error: unknown) {
    console.error('[Vercel Function] Application initialization failed:', {
      error,
      method: req.method,
      path: req.url?.split('?')[0],
    });

    if (res.headersSent) {
      return;
    }

    res.status(503).json({
      success: false,
      error: 'APPLICATION_INITIALIZATION_FAILED',
      message: 'The application backend could not initialize.',
    });
  }
}
