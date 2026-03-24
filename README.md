# Ecommerce Project

Node.js + Express + EJS ecommerce app with MongoDB integration.

## Features
- JWT authentication (signup/login/logout)
- Role-based access control (admin-only product creation)
- Dynamic home page, listing page, and detail page from MongoDB
- Server-side search by product name and category
- Server-side pagination on products listing

## Local Setup
1. Install dependencies:
   npm install
2. Create environment file:
   copy .env.example .env
3. Seed products:
   npm run seed
4. Start server:
   npm start

## Auth Notes
- First user created via signup is assigned admin role automatically.
- Admin can add products at /admin/products/new.

## Deployment (Render)
1. Push this repo to GitHub.
2. Create a new Web Service on Render and connect the repo.
3. Render will read render.yaml automatically, or use:
   - Build Command: npm install
   - Start Command: npm start
4. Add environment variables in Render dashboard:
   - MONGO_URI
   - JWT_SECRET
   - NODE_ENV=production
5. Deploy and open the provided Render URL.

## Required Environment Variables
- MONGO_URI
- JWT_SECRET
- PORT (optional, Render sets this automatically)
