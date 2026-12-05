import type { Request, Response } from 'express';
import { createServerApp } from '../server/app.ts';

const dispatchPathParameter = '__vercel_dispatch';
let appPromise: ReturnType<typeof createServerApp> | undefined;

export default async function handler(req: Request, res: Response): Promise<void> {
  const requestUrl = new URL(req.url ?? '/', 'http://vercel.internal');
  const dispatchPath = requestUrl.searchParams.get(dispatchPathParameter);

  if (dispatchPath !== null) {
    const originalPath =
      dispatchPath === ''
        ? '/api'
        : `/api/${dispatchPath.split('/').map(encodeURIComponent).join('/')}`;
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
}
