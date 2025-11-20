# Simple Social

Small multi-user social web app built with Node/Express, MongoDB and EJS for S2B.

## Features

- Node/Express multi-user social app
- Users can register, log in and stay logged in with session cookies
- User model includes firstname and lastname
- Profile page where the logged-in user can edit their firstname and lastname
- Posts stored in MongoDB with author reference
- Feed page showing all posts from all users
- Admin-only login (configured via `.env`) that gives access to `/admin`
- Admin dashboard shows all users and posts and allows deleting users and posts
- Secrets (Mongo URI, session secret, admin credentials) stored in `.env` which is excluded from GitHub with `.gitignore`

## Tech

- Node.js / Express
- EJS templates
- MongoDB / Mongoose
- express-session for session cookies
- bcryptjs for password hashing
