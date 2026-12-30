# SocialPulse

**Manage every voice in one pulse.**

SocialPulse is an educational full-stack social media application. It provides account registration, a post feed, likes, comments, following, friend requests, direct messages, profile editing and basic engagement analytics.

## Features

- User registration and login with bcrypt password hashing and JWT authentication
- Create text posts and image posts
- View your feed, your own posts and trending posts
- Like posts and add comments
- Discover users and follow or unfollow accounts
- Send friend requests from Discover and respond to incoming requests
- Exchange direct messages
- Edit your display name, bio and website
- View post, like, comment, follower and view statistics
- Change your password and delete your account
- Responsive login, signup and dashboard pages

## Features not included

The following are not implemented and are not presented as working features:

- Live notifications or notification preferences
- Two-factor authentication
- Profile photo uploads or profile visibility controls
- Password reset emails
- Scheduled post publishing
- Instagram or other social-network OAuth integrations
- Weekly email reports

## Technology

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Backend | Node.js, Express 5 |
| Database | MySQL with mysql2 |
| Authentication | JWT and bcryptjs |
| Charts | Chart.js |

## Repository structure

The project uses a flat root layout. Keep the frontend files together unless you also update the static-file allowlist in server.js.

- .github/workflows/ci.yml — GitHub Actions checks
- .env.example — safe environment template
- .gitignore — excludes secrets and generated files
- auth.css and auth.js — login and signup
- dashboard.css, dashboard.html and dashboard.js — main application
- database.sql — database and table schema only; no demo records
- index.html — login page
- package.json and package-lock.json — Node.js project configuration
- readme.md — project documentation
- server.js — Express API and frontend server
- signup.html — registration page

## Deployment

This repository contains source code; GitHub does not run the Node.js server or MySQL database. GitHub Pages alone cannot host this application because it requires an Express backend and a MySQL database.

1. Connect this GitHub repository to a hosting provider that supports Node.js.
2. Create a MySQL database with your database provider.
3. Run database.sql once using the database provider's SQL console or migration tool. It creates the socialpulse database and required tables; it does not insert demo users or posts.
4. Add the environment variables listed below to the hosting provider's application settings.
5. Set the start command to npm start and the Node.js version to 18 or newer.
6. Deploy the application. Express serves the frontend and API from the same application origin.

If the frontend is hosted on a separate domain, set CORS_ORIGIN to the exact frontend origin. Do not use a wildcard for a production application.

## Environment variables

Configure these values in your hosting provider. Keep actual credentials out of GitHub.

| Variable | Purpose |
|---|---|
| PORT | Port supplied by the hosting provider |
| DB_HOST | MySQL server hostname |
| DB_USER | MySQL username |
| DB_PASS | MySQL password |
| DB_NAME | Database name; normally socialpulse |
| JWT_SECRET | Private random secret of at least 32 characters |
| CORS_ORIGIN | Optional exact frontend origin when hosted separately |

A safe template is provided in .env.example. Never commit a real .env file, database password or JWT secret.

## API overview

Authenticated endpoints require an Authorization: Bearer YOUR_JWT_TOKEN header.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Application and database health |
| POST | /api/auth/signup | Register an account |
| POST | /api/auth/login | Sign in |
| GET, POST | /api/posts | Read feed and create posts |
| GET | /api/posts/trending | Read trending posts |
| POST | /api/posts/:id/view | Record a post view |
| POST | /api/posts/:id/like | Toggle a like |
| POST | /api/posts/:id/comment | Add a comment |
| GET | /api/posts/:id/comments | Read comments |
| GET | /api/users/:id/stats | Read network counts |
| GET | /api/users/:id/analytics | Read engagement analytics |
| GET | /api/users/:id/network | Read friends and followers |
| POST | /api/users/:id/follow | Follow or unfollow |
| GET | /api/users/all | Discover users |
| POST | /api/friend-requests | Send a friend request |
| PUT | /api/users/profile | Update profile |
| PUT | /api/users/password | Change password |
| POST | /api/messages | Send a direct message |
| DELETE | /api/users/me | Delete the signed-in account |
| GET | /api/messages/:userId | Read a conversation |

## Quality checks

GitHub Actions runs the repository checks on pushes and pull requests. The current automated check validates JavaScript syntax. It does not replace end-to-end browser tests or tests against a real MySQL service.

For deployment, use a separate test database first and verify registration, login, posts, likes, comments, following, messaging, analytics and account deletion before inviting users.

## Security notes

- Use a unique JWT secret with at least 32 characters.
- Keep database credentials in hosting-provider environment settings.
- Use HTTPS in production.
- Restrict CORS to the actual frontend origin when a separate frontend is used.
- Back up the database before applying schema changes.
- This is an educational project; review it before using it with real users or sensitive information.
