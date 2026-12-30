# SocialPulse — Social Media Management System

A full-stack social media management project built with **HTML, CSS, JavaScript, Node.js, Express and MySQL**.

> **Manage every voice in one pulse.**

## Features

- Account registration and login with bcrypt password hashing and JWT authentication
- Personalised feed and post creation with optional images
- Like, comment and delete-post actions
- Follow users, friend requests and user discovery
- Direct messaging
- Profile editing and password updates
- Analytics for posts, engagement, views and network activity
- Responsive dashboard interface

## Technology

| Layer | Tools |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express |
| Database | MySQL, mysql2 |
| Authentication | JSON Web Tokens, bcryptjs |

## Repository structure

This repository currently uses a **flat root layout**. Keep the files in the root unless you also change the paths in the HTML and Express server.

```text
socialmedia-/
├── index.html          # Login page
├── signup.html         # Registration page
├── dashboard.html      # Main application dashboard
├── auth.css            # Login and signup styles
├── dashboard.css       # Dashboard styles
├── auth.js             # Login and signup logic
├── dashboard.js        # Dashboard interactions
├── instagram.js        # Optional Instagram integration
├── server.js           # Express API and static server
├── database.sql        # MySQL schema and sample data
├── package.json
├── package-lock.json
├── .env.example
└── .gitignore
```

## Requirements

- Node.js 18 or newer
- MySQL 8 or compatible MySQL server
- npm

## Setup

1. Clone this repository and open its folder in a terminal.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create the database and tables:

   ```bash
   mysql -u root -p < database.sql
   ```

4. Copy `.env.example` to `.env` and set your database credentials and a random JWT secret of at least 32 characters.
5. Start the application:

   ```bash
   npm start
   ```

6. Open **http://localhost:5000** in your browser.

For development with automatic Node.js restart, use `npm run dev`.

Before starting, you can check the JavaScript files for syntax errors with:

```bash
npm run check
```

## Environment variables

See [`.env.example`](.env.example). Never commit your real `.env` file, database password, JWT secret or private API credentials.

## API overview

All API routes are prefixed with `/api`. Authenticated routes expect:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET / POST | `/api/posts` | Read and create posts |
| POST | `/api/posts/:id/like` | Toggle a like |
| POST | `/api/posts/:id/comment` | Add a comment |
| GET | `/api/users/all` | Discover users |

Additional routes for profiles, analytics, friends, followers and messages are implemented in `server.js`.

## Important notes

- Express serves the frontend, so pages and API requests use the same origin.
- Configure `CORS_ORIGIN` only if the frontend is hosted separately.
- Demo credentials are not guaranteed. Create an account through the signup page or add test users to your development database.
- Instagram login requires valid Meta developer configuration and a correctly configured OAuth backend. Do not publish access tokens or app secrets.
- Back up an existing database before applying schema changes.

## Project status

This is an educational full-stack project. Test authentication, messaging, account settings and database migrations before deploying it publicly.
