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

## Run locally

- Backend: `cd backend`, create `.env` from `.env.example`, then run `npm install` and `npm run dev`.
- Frontend: `cd frontend`, run `npm install` and `npm run dev`.
