// ============================================
//  SocialPulse — server.js   (COMPLETE FIXED v3)
//  Fixes:
//   1. image_url LONGTEXT so base64 photos save correctly
//   2. Followers/Following/Friends show real counts
//   3. Messages contacts works correctly
//   4. Analytics shows real data
//   5. My Posts shows real posts
// ============================================

require("dotenv").config();

const express = require("express");
const mysql   = require("mysql2/promise");
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const cors    = require("cors");
const path    = require("path");

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGIN || "").split(",").map(value => value.trim()).filter(Boolean);
app.use(cors({ origin: (origin, callback) => {
  if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
  return callback(new Error("Origin not allowed by CORS"));
} }));
// Increased to 50mb to support base64 image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ── Serve Frontend ────────────────────────────
app.use(express.static(__dirname));

// ── Database ──────────────────────────────────
const pool = mysql.createPool({
  host:             process.env.DB_HOST || "localhost",
  user:             process.env.DB_USER || "root",
  password:         process.env.DB_PASS || "",
  database:         process.env.DB_NAME || "socialpulse",
  waitForConnections: true,
  connectionLimit:  10
});

// ── Auto-create & fix tables on startup ───────
async function ensureTables() {
  await pool.query(`CREATE TABLE IF NOT EXISTS followers (id INT AUTO_INCREMENT PRIMARY KEY, follower_id INT NOT NULL, following_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY unique_follow (follower_id, following_id))`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS friend_requests (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      sender_id   INT NOT NULL,
      receiver_id INT NOT NULL,
      status      ENUM('pending','accepted','rejected') DEFAULT 'pending',
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_req (sender_id, receiver_id)
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_views (
      id        INT AUTO_INCREMENT PRIMARY KEY,
      post_id   INT NOT NULL,
      user_id   INT NOT NULL,
      viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_view (post_id, user_id)
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS comments (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      post_id    INT NOT NULL,
      user_id    INT NOT NULL,
      text       TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ── FIX: image_url must be LONGTEXT for base64 images ──
  try { await pool.query("ALTER TABLE posts ADD COLUMN image_url LONGTEXT"); }
  catch {
    try { await pool.query("ALTER TABLE posts MODIFY COLUMN image_url LONGTEXT"); } catch {}
  }
  try { await pool.query("ALTER TABLE posts ADD COLUMN view_count INT DEFAULT 0"); } catch {}
  try { await pool.query("ALTER TABLE messages ADD COLUMN is_read TINYINT DEFAULT 0"); } catch {}
  try { await pool.query("ALTER TABLE users ADD COLUMN bio TEXT"); } catch {}
  try { await pool.query("ALTER TABLE users ADD COLUMN website VARCHAR(255)"); } catch {}
  try { await pool.query("ALTER TABLE users ADD COLUMN profile_pic TEXT"); } catch {}
  try { await pool.query("ALTER TABLE users ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"); } catch {}

  console.log("✅ Tables verified/fixed");
}

(async () => {
  try {
    const c = await pool.getConnection();
    console.log("✅ MySQL Connected");
    c.release();
    await ensureTables();
  } catch (e) {
    console.error("❌ MySQL Error:", e.message);
  }
})();

// ── JWT ───────────────────────────────────────
const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) throw new Error("JWT_SECRET must be set in .env and contain at least 32 characters.");

function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "No token provided" });
  try {
    req.userId = jwt.verify(token, SECRET).id;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// ── Home ──────────────────────────────────────
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date() }));


