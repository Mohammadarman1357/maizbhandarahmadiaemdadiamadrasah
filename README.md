<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/583376fe-6da7-42f0-8827-d69d37e49087

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Deploy to Vercel

Deploy this repository as one Vercel project. `npm run build` creates the Vite
site in `dist`; `api/[...path].ts` forwards `/api/*` requests to the same
Express app used by the local server. Non-API routes fall back to `dist/index.html`
so localized React Router paths continue to work on refresh.

Set these environment variables in the Vercel project:

- `MONGODB_URI` (required): MongoDB Atlas connection string.
- `BETTER_AUTH_SECRET` (required): a stable secret of at least 32 characters.
- `BETTER_AUTH_URL` or `APP_URL` (required for production): the canonical HTTPS
  site origin, such as `https://example.com`. Setting both to the same origin
  also keeps authentication and SEO URLs consistent.
- `MONGODB_DB_NAME` (optional): defaults to `maizbhandar_madrasah`.
- `SUPER_ADMIN` and `SUPER_ADMIN_PASSWORD` (optional): used to provision the
  environment Super Admin only when that email does not already exist. Existing
  users, credentials, roles, and collections are not reset.

Add optional integration keys such as `IMGBB_API_KEY` or
`GOOGLE_SITE_VERIFICATION` only if those integrations are needed. Configure
variables for each Vercel environment you deploy, and ensure MongoDB Atlas
network access permits connections from the Vercel functions. No separate
Express service or Vercel Dashboard build override is required.
