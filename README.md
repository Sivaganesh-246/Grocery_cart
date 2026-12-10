# FreshMart Grocery Shop

React frontend and Express/MongoDB API for the grocery shop.

## Deploy on Netlify

The root `netlify.toml` config builds the frontend and deploys the Express API as a Netlify Function. Import this repository into Netlify and use the included build settings.

Add these environment variables in the Netlify site settings for Functions:

- `MONGODB_URI`
- `JWT_SECRET`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`

Keep these values in Netlify's environment-variable settings; do not commit them to the repository. Configure MongoDB Atlas network access so the deployed function can connect to the cluster.

The frontend and API share the same Netlify domain, so leave `VITE_API_URL` unset. Netlify routes `/api/*` requests to the function.

## Deploy frontend and backend separately

For a separate frontend host and backend host (for example, Render Static Site and Web Service):

1. Deploy the backend as a Web Service with root directory `backend`, build command `npm ci`, and start command `npm start`.
2. Set the backend environment variables `MONGODB_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `FRONTEND_URL`. Set `FRONTEND_URL` to the frontend's full origin (scheme and domain only, no path). Multiple allowed origins can be comma-separated.
3. Deploy the frontend as a Static Site with root directory `frontend`, build command `npm ci && npm run build`, and publish directory `dist`.
4. Set the frontend build environment variable `VITE_API_URL` to the backend URL ending in `/api`, for example `https://your-backend.onrender.com/api`, then redeploy the frontend.
5. Configure MongoDB Atlas network access to allow connections from the backend host.

Do not use `localhost` for either deployment URL; it refers to the visitor's device in a deployed browser.

## Run locally

- Backend: `cd backend`, create `.env` from `.env.example`, then run `npm install` and `npm run dev`.
- Frontend: `cd frontend`, run `npm install` and `npm run dev`.
