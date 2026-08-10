# SocialPulse — Frontend
### College DBMS Project | Social Media Management System

---

## 📁 Folder Structure

```
frontend/
├── login.html          ← Login page
├── signup.html         ← Signup / register page
├── dashboard.html      ← Main dashboard (all pages inside)
├── css/
│   ├── auth.css        ← Styles for login & signup pages
│   └── dashboard.css   ← Styles for dashboard layout & components
└── js/
    ├── auth.js         ← Login/Signup form validation & API calls
    └── dashboard.js    ← Full dashboard logic (posts, likes, comments, nav)
```

---

## 🚀 How to Run (Frontend Only — Demo Mode)

No server needed! Just open `login.html` in a browser.

**Demo credentials:**
- Email: `demo@socialpulse.com`
- Password: `demo1234`

Or click **"Demo Account"** on the login page to auto-fill.

---

## 🎨 Features Implemented

### Auth Pages
- ✅ Login with email + password validation
- ✅ Signup with name, email, username, password
- ✅ Password strength meter (4 levels)
- ✅ Show/hide password toggle
- ✅ Inline error messages per field
- ✅ Loading state on buttons
- ✅ JWT token stored in `localStorage`

### Dashboard
- ✅ Sidebar navigation (Home, Posts, Analytics, Messages, Profile, Settings)
- ✅ Mobile hamburger menu with overlay
- ✅ Topbar with notification bell and avatar

### Home Feed (Posts)
- ✅ Create post (text + optional image)
- ✅ Image upload with preview and remove
- ✅ Emoji picker
- ✅ Character counter (500 limit)
- ✅ Post cards with author, timestamp, content, image
- ✅ Like button with toggle (optimistic UI)
- ✅ Comment section (expandable)
- ✅ Add comments inline
- ✅ Delete own posts
- ✅ Share post (copy to clipboard)
- ✅ Feed tabs: All Posts / My Posts

### Analytics
- ✅ Metric cards: Posts, Likes, Comments, Reach
- ✅ Engagement bar chart (CSS-based)
- ✅ Top performing post preview

### Messages
- ✅ Contacts list with avatar, preview, time
- ✅ Chat area placeholder
- ✅ Message badge counter

### Profile
- ✅ Profile banner + avatar
- ✅ Stats (Posts, Likes, Comments)
- ✅ Edit name, bio, website
- ✅ My posts list

### Settings
- ✅ Toggle switches (2FA, notifications, privacy)
- ✅ Change password modal with validation
- ✅ Delete account with confirmation

---

## 🔗 API Integration

The frontend auto-falls back to **demo mode** if the backend is not running.

When backend IS running (`http://localhost:5000`), it calls:

| Method | Endpoint              | Description          |
|--------|-----------------------|----------------------|
| POST   | /api/auth/login       | Login user           |
| POST   | /api/auth/signup      | Register user        |
| GET    | /api/posts            | Get all posts        |
| POST   | /api/posts            | Create post          |
| DELETE | /api/posts/:id        | Delete post          |
| POST   | /api/posts/:id/like   | Toggle like          |
| POST   | /api/posts/:id/comments | Add comment        |

---

## 🛠 Tech Stack

- **HTML5** — Semantic structure
- **CSS3** — Custom properties, Flexbox, Grid, animations
- **Vanilla JavaScript** — No framework dependencies
- **Google Fonts** — DM Sans + Syne

---

## 📸 Design System

| Token          | Value         |
|----------------|---------------|
| Primary        | `#3B7CF4`     |
| Accent         | `#06C8A0`     |
| Background     | `#F5F7FA`     |
| Surface        | `#FFFFFF`     |
| Text           | `#0F172A`     |
| Muted Text     | `#64748B`     |
| Border         | `#E2E8F0`     |
| Font (UI)      | DM Sans       |
| Font (Display) | Syne          |

---

## ⏭ Next Step

Reply with **"Generate backend"** to get the complete Node.js + Express + MySQL backend code!