# SocialPulse — Social Media Management System

**Manage every voice in one pulse.**

SocialPulse is an educational full-stack social media management application built with HTML, CSS, vanilla JavaScript, Node.js, Express and MySQL.

## Features

- User registration and login with bcrypt password hashing and JWT authentication
- Personalised post feed and post creation with optional images
- Like and comment on posts
- Discover users, follow/unfollow and send or respond to friend requests
- Direct messaging between registered users
- Profile editing and password updates
- Engagement analytics for posts, likes, comments and views
- Account deletion with related application data removed in a database transaction
- Responsive login, signup and dashboard pages
- Image-only posts are supported alongside text posts
- Notifications are currently a placeholder; live notification delivery is not implemented
- Two-factor authentication, notification preferences, weekly email reports, and profile visibility controls are not implemented

> Instagram OAuth, password reset emails, scheduled publishing and live notifications are not implemented in this version. The interface does not offer these as working integrations.

## Technology

| Area | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Backend | Node.js, Express |
| Database | MySQL, mysql2 |
| Authentication | JWT, bcryptjs |
| Charts | Chart.js |

## Repository structure

The project currently uses a flat root layout. Keep these files together unless you also update the paths in the application.

```text
socialmedia-/
├── index.html          # Login page
├── signup.html         # Registration page
├── dashboard.html      # Main application
├── auth.css            # Login and signup styles
├── auth.js             # Authentication forms
├── dashboard.css       # Dashboard styles
├── dashboard.js        # Dashboard features
├── server.js           # Express server and API routes
├── database.sql        # MySQL schema and sample records
├── package.json        # Dependencies and scripts
├── package-lock.json   # Locked dependency versions
├── .env.example        # Environment variable template
└── .gitignore          # Files excluded from Git
```

## Requirements

- Node.js 18 or newer
- MySQL 8 or a compatible MySQL server
- npm

## Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/kunal07-cmyk/socialmedia-.git
   cd socialmedia-
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create the database and tables:

   ```bash
   mysql -u root -p < database.sql
   ```

   The SQL file creates the `socialpulse` database and its tables only. It contains no sample users or demo records; register through the signup page after starting the app. Back up an existing database before running schema scripts against it.

4. Create your local environment file by copying `.env.example` to `.env`. Then set your MySQL details and a unique random JWT secret of at least 32 characters.

   Example:

   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASS=your_mysql_password
   DB_NAME=socialpulse
   JWT_SECRET=replace_with_a_long_random_secret_of_32_or_more_characters
   CORS_ORIGIN=
   ```

5. Check JavaScript syntax:

   ```bash
   npm run check
   ```

6. Start the server:

   ```bash
   npm start
   ```

7. Open [http://localhost:5000](http://localhost:5000).

For development with Node's built-in watch mode, run `npm run dev`.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | Port used by Express (default: 5000) |
| `DB_HOST` | MySQL host |
| `DB_USER` | MySQL username |
| `DB_PASS` | MySQL password |
| `DB_NAME` | Database name (default: socialpulse) |
| `JWT_SECRET` | Private signing secret; minimum 32 characters |
| `CORS_ORIGIN` | Optional comma-separated allowed origins for a separately hosted frontend |

Never commit your real `.env` file, database password, JWT secret or private credentials.

## API overview

Authenticated endpoints use this request header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API health check |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Sign in |
| GET, POST | `/api/posts` | Read feed and create posts |
| GET | `/api/posts/trending` | View trending posts |
| POST | `/api/posts/:id/like` | Toggle a like |
| POST | `/api/posts/:id/comment` | Add a comment |
| GET | `/api/posts/:id/comments` | Read comments |
| GET | `/api/users/:id/analytics` | Read account analytics |
| GET | `/api/users/:id/network` | Read friends and followers |
| POST | `/api/users/:id/follow` | Follow or unfollow |
| PUT | `/api/users/profile` | Update profile |
| PUT | `/api/users/password` | Change password |
| DELETE | `/api/users/me` | Delete the signed-in account |
| GET, POST | `/api/messages` | Read and send messages |

Additional routes for user discovery and friend requests are implemented in `server.js`.

## Project checks and limitations

- `npm run check` checks the syntax of the server and browser JavaScript files. It does not replace database or browser testing.
- MySQL must be running and the `.env` values must be correct before the server can start.
- Test account registration, login, posts, messaging, analytics and account deletion with a development database before deployment.
- This is a college/learning project. Review security, privacy, input validation and deployment settings before exposing it publicly.
