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
const PORT = Number(process.env.PORT) || 5000;
const requiredEnv = ["DB_HOST", "DB_USER", "DB_PASS", "DB_NAME", "JWT_SECRET"];
const missingEnv = requiredEnv.filter(key => !process.env[key]);
if (missingEnv.length) {
  throw new Error(`Missing required environment variables: ${missingEnv.join(", ")}`);
}

// ── Middleware ────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGIN || "").split(",").map(value => value.trim()).filter(Boolean);
app.use(cors({ origin: (origin, callback) => {
  if (!origin) return callback(null, true);
  return callback(null, allowedOrigins.includes(origin));
} }));
// Keep request bodies bounded; image uploads must fit within this limit.
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── Serve Frontend ────────────────────────────
// Serve only browser-facing assets. Do not expose server.js, database.sql, package files or .env.
const publicFiles = new Set([
  "index.html", "signup.html", "dashboard.html",
  "auth.css", "auth.js", "dashboard.css", "dashboard.js",
]);
const frontendStatic = express.static(__dirname, { dotfiles: "deny", index: false });
app.use((req, res, next) => {
  const fileName = path.basename(req.path);
  if (req.path === "/" + fileName && publicFiles.has(fileName)) {
    return frontendStatic(req, res, next);
  }
  next();
});

// ── Database ──────────────────────────────────
const pool = mysql.createPool({
  host:             process.env.DB_HOST,
  user:             process.env.DB_USER,
  password:         process.env.DB_PASS,
  database:         process.env.DB_NAME,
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
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected", time: new Date() });
  } catch (error) {
    console.error("Health check failed:", error.message);
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

// ============================================

app.post("/api/auth/signup", async (req, res) => {
  try {
    const firstName = String(req.body.firstName || "").trim();
    const lastName = String(req.body.lastName || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const username = String(req.body.username || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!firstName || !email || !username || !password)
      return res.status(400).json({ success: false, message: "All fields are required" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ success: false, message: "Enter a valid email address" });
    if (!/^[a-z0-9_.]{3,30}$/.test(username))
      return res.status(400).json({ success: false, message: "Username must be 3–30 characters using letters, numbers, dots or underscores" });
    if (password.length < 8)
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ? OR username = ?", [email, username]);
    if (existing.length)
      return res.status(409).json({ success: false, message: "Email or username is already registered." });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (first_name, last_name, email, username, password) VALUES (?, ?, ?, ?, ?)",
      [firstName, lastName, email, username, hash]
    );
    const token = jwt.sign({ id: result.insertId }, SECRET, { expiresIn: "7d" });
    res.status(201).json({
      success: true, token,
      user: { id: result.insertId, first_name: firstName, last_name: lastName, email, username, bio: "", website: "" }
    });
  } catch (e) {
    console.error("Signup error:", e.message);
    res.status(500).json({ success: false, message: "Unable to create account right now." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password)
      return res.status(400).json({ success: false, message: "Email and password are required" });

    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (rows.length === 0)
      return res.status(400).json({ success: false, message: "No account found with that email" });

    const user    = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ success: false, message: "Wrong password. Please try again." });

    const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: "7d" });
    res.json({
      success: true, token,
      user: {
        id: user.id, first_name: user.first_name, last_name: user.last_name || "",
        email: user.email, username: user.username,
        bio: user.bio || "", website: user.website || "", profile_pic: user.profile_pic || null
      }
    });
  } catch (e) { console.error("Request failed:", e.message); res.status(500).json({ success: false, message: "Something went wrong. Please try again." }); }
});

// ============================================
//  POST ROUTES
// ============================================

app.post("/api/posts", auth, async (req, res) => {
  try {
    const content = String(req.body.content || "").trim();
    const imageUrl = typeof req.body.image_url === "string" ? req.body.image_url : null;
    if (!content && !imageUrl)
      return res.status(400).json({ success: false, message: "Write a post or select an image." });
    if (imageUrl && !/^(data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/]+=*|https:\/\/\S+)$/i.test(imageUrl))
      return res.status(400).json({ success: false, message: "Use a supported image file or HTTPS image URL." });
    const [r] = await pool.query(
      "INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)",
      [req.userId, content, imageUrl]
    );
    res.json({ success: true, id: r.insertId });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

// ── Feed: your posts + followed users' posts ──
app.get("/api/posts", auth, async (req, res) => {
  try {
    const { user_id } = req.query;
    const me = req.userId;

    let whereClause, params;
    if (user_id) {
      whereClause = "WHERE p.user_id = ?";
      params = [me, me, parseInt(user_id)];
    } else {
      whereClause = `WHERE (p.user_id = ? OR p.user_id IN (SELECT following_id FROM followers WHERE follower_id = ?))`;
      params = [me, me, me, me];
    }

    const [posts] = await pool.query(`
      SELECT
        p.*,
        u.first_name, u.last_name, u.username,
        COUNT(DISTINCT l.id)              AS like_count,
        COUNT(DISTINCT c.id)              AS comment_count,
        COALESCE(p.view_count, 0)         AS view_count,
        MAX(CASE WHEN l2.user_id = ? THEN 1 ELSE 0 END) AS user_liked
      FROM posts p
      JOIN  users    u  ON p.user_id  = u.id
      LEFT JOIN likes    l  ON l.post_id  = p.id
      LEFT JOIN comments c  ON c.post_id  = p.id
      LEFT JOIN likes    l2 ON l2.post_id = p.id AND l2.user_id = ?
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 50
    `, params);

    res.json(posts);
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.get("/api/posts/trending", auth, async (req, res) => {
  try {
    const [posts] = await pool.query(`
      SELECT p.*, u.first_name, u.last_name, u.username,
        COUNT(DISTINCT l.id)      AS like_count,
        COUNT(DISTINCT c.id)      AS comment_count,
        COALESCE(p.view_count, 0) AS view_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      LEFT JOIN likes    l ON l.post_id = p.id
      LEFT JOIN comments c ON c.post_id = p.id
      WHERE p.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY p.id
      ORDER BY (COUNT(DISTINCT l.id) + COALESCE(p.view_count, 0)) DESC
      LIMIT 20
    `);
    res.json(posts);
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.post("/api/posts/:id/view", auth, async (req, res) => {
  try {
    const postId = req.params.id;
    await pool.query("INSERT IGNORE INTO post_views (post_id, user_id) VALUES (?, ?)", [postId, req.userId]);
    await pool.query(
      "UPDATE posts SET view_count = (SELECT COUNT(*) FROM post_views WHERE post_id = ?) WHERE id = ?",
      [postId, postId]
    );
    res.json({ success: true });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.post("/api/posts/:id/like", auth, async (req, res) => {
  try {
    const postId = req.params.id;
    const [ex] = await pool.query("SELECT id FROM likes WHERE user_id = ? AND post_id = ?", [req.userId, postId]);
    if (ex.length > 0) {
      await pool.query("DELETE FROM likes WHERE user_id = ? AND post_id = ?", [req.userId, postId]);
    } else {
      await pool.query("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", [req.userId, postId]);
    }
    const [[cnt]] = await pool.query("SELECT COUNT(*) AS c FROM likes WHERE post_id = ?", [postId]);
    res.json({ success: true, liked: ex.length === 0, like_count: cnt.c });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.post("/api/posts/:id/comment", auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ message: "Comment cannot be empty" });
    await pool.query("INSERT INTO comments (post_id, user_id, text) VALUES (?, ?, ?)",
      [req.params.id, req.userId, text.trim()]);
    res.json({ success: true });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.get("/api/posts/:id/comments", auth, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.*, u.first_name, u.last_name, u.username
      FROM comments c JOIN users u ON c.user_id = u.id
      WHERE c.post_id = ? ORDER BY c.created_at ASC
    `, [req.params.id]);
    res.json(rows);
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

// ============================================
//  USER ROUTES
// ============================================

app.get("/api/users/:id/stats", auth, async (req, res) => {
  try {
    const uid = parseInt(req.params.id);
    const [[fwr]] = await pool.query("SELECT COUNT(*) c FROM followers WHERE following_id = ?", [uid]);
    const [[fwg]] = await pool.query("SELECT COUNT(*) c FROM followers WHERE follower_id = ?", [uid]);
    const [[fr]]  = await pool.query(
      "SELECT COUNT(*) c FROM friend_requests WHERE status='accepted' AND (sender_id=? OR receiver_id=?)", [uid, uid]);
    res.json({ followers: fwr.c, following: fwg.c, friends: fr.c });
  } catch (error) {
    console.error("Network stats failed:", error.message);
    res.status(500).json({ success: false, message: "Unable to load network statistics." });
  }
});

app.get("/api/users/:id/analytics", auth, async (req, res) => {
  try {
    const uid = parseInt(req.params.id);
    const [[posts]]     = await pool.query("SELECT COUNT(*) c FROM posts WHERE user_id=?", [uid]);
    const [[likes]]     = await pool.query("SELECT COUNT(*) c FROM likes l JOIN posts p ON l.post_id=p.id WHERE p.user_id=?", [uid]);
    const [[comments]]  = await pool.query("SELECT COUNT(*) c FROM comments c2 JOIN posts p ON c2.post_id=p.id WHERE p.user_id=?", [uid]);
    const [[views]]     = await pool.query("SELECT COALESCE(SUM(view_count),0) c FROM posts WHERE user_id=?", [uid]);
    const [[followers]] = await pool.query("SELECT COUNT(*) c FROM followers WHERE following_id=?", [uid]);
    const [[following]] = await pool.query("SELECT COUNT(*) c FROM followers WHERE follower_id=?", [uid]);
    const [[friends]]   = await pool.query(
      "SELECT COUNT(*) c FROM friend_requests WHERE status='accepted' AND (sender_id=? OR receiver_id=?)", [uid, uid]);
    const [[reach]] = await pool.query(
      "SELECT COUNT(DISTINCT pv.user_id) c FROM post_views pv JOIN posts p ON pv.post_id=p.id WHERE p.user_id=?", [uid]);

    const [topArr] = await pool.query(`
      SELECT p.*, COUNT(DISTINCT l.id) AS like_count, COUNT(DISTINCT c2.id) AS comment_count
      FROM posts p
      LEFT JOIN likes    l  ON l.post_id  = p.id
      LEFT JOIN comments c2 ON c2.post_id = p.id
      WHERE p.user_id = ?
      GROUP BY p.id ORDER BY (COUNT(DISTINCT l.id) + COALESCE(p.view_count,0)) DESC LIMIT 1
    `, [uid]);

    const [trending] = await pool.query(`
      SELECT p.*, u.username, COUNT(DISTINCT l.id) AS like_count, COUNT(DISTINCT c2.id) AS comment_count
      FROM posts p JOIN users u ON p.user_id = u.id
      LEFT JOIN likes    l  ON l.post_id  = p.id
      LEFT JOIN comments c2 ON c2.post_id = p.id
      WHERE p.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY p.id ORDER BY (COUNT(DISTINCT l.id) + COALESCE(p.view_count,0)) DESC LIMIT 5
    `);

    const [weekly] = await pool.query(`
      SELECT DATE(d.day) AS day,
        COALESCE((SELECT COUNT(*) FROM likes l JOIN posts p ON l.post_id=p.id
          WHERE p.user_id=? AND DATE(l.created_at)=DATE(d.day)),0) AS likes,
        COALESCE((SELECT COUNT(*) FROM comments c2 JOIN posts p ON c2.post_id=p.id
          WHERE p.user_id=? AND DATE(c2.created_at)=DATE(d.day)),0) AS comments,
        COALESCE((SELECT COUNT(*) FROM post_views pv JOIN posts p ON pv.post_id=p.id
          WHERE p.user_id=? AND DATE(pv.viewed_at)=DATE(d.day)),0) AS views
      FROM (SELECT DATE_SUB(CURDATE(), INTERVAL n DAY) AS day
            FROM (SELECT 6 n UNION SELECT 5 UNION SELECT 4
                  UNION SELECT 3 UNION SELECT 2 UNION SELECT 1 UNION SELECT 0) x) d
      ORDER BY d.day ASC
    `, [uid, uid, uid]);

    res.json({
      posts: posts.c, likes: likes.c, comments: comments.c, views: views.c,
      followers: followers.c, following: following.c, friends: friends.c, reach: reach.c,
      top_post: topArr[0] || null, trending, weekly
    });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.get("/api/users/:id/network", auth, async (req, res) => {
  try {
    const uid = parseInt(req.params.id);
    const [friends] = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.username, fr.id AS request_id,
        (SELECT COUNT(*) FROM followers f2 WHERE f2.following_id=u.id) AS followers_count
      FROM friend_requests fr
      JOIN users u ON (IF(fr.sender_id=?, fr.receiver_id, fr.sender_id) = u.id)
      WHERE fr.status='accepted' AND (fr.sender_id=? OR fr.receiver_id=?)
    `, [uid, uid, uid]);
    const [followers] = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.username,
        (SELECT COUNT(*) FROM followers f2 WHERE f2.following_id=u.id) AS followers_count
      FROM followers f JOIN users u ON f.follower_id=u.id WHERE f.following_id=?
    `, [uid]);
    const [following] = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.username,
        (SELECT COUNT(*) FROM followers f2 WHERE f2.following_id=u.id) AS followers_count
      FROM followers f JOIN users u ON f.following_id=u.id WHERE f.follower_id=?
    `, [uid]);
    const [requests] = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.username, fr.id AS request_id,
        (SELECT COUNT(*) FROM followers f2 WHERE f2.following_id=u.id) AS followers_count
      FROM friend_requests fr JOIN users u ON fr.sender_id=u.id
      WHERE fr.receiver_id=? AND fr.status='pending'
    `, [uid]);
    res.json({ friends, followers, following, requests });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.post("/api/users/:id/follow", auth, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id);
    if (targetId === req.userId)
      return res.status(400).json({ message: "Cannot follow yourself" });
    const [ex] = await pool.query(
      "SELECT id FROM followers WHERE follower_id=? AND following_id=?", [req.userId, targetId]);
    if (ex.length > 0) {
      await pool.query("DELETE FROM followers WHERE follower_id=? AND following_id=?", [req.userId, targetId]);
      res.json({ success: true, following: false });
    } else {
      await pool.query("INSERT INTO followers (follower_id, following_id) VALUES (?,?)", [req.userId, targetId]);
      res.json({ success: true, following: true });
    }
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.put("/api/users/profile", auth, async (req, res) => {
  try {
    const firstName = String(req.body.first_name || "").trim();
    const lastName = String(req.body.last_name || "").trim();
    const bio = String(req.body.bio || "").trim();
    const website = String(req.body.website || "").trim();

    if (!firstName || firstName.length > 50 || lastName.length > 50 || bio.length > 160)
      return res.status(400).json({ success: false, message: "Check your name and bio lengths." });

    if (website) {
      let parsedWebsite;
      try { parsedWebsite = new URL(website); } catch {}
      if (!parsedWebsite || !["http:", "https:"].includes(parsedWebsite.protocol))
        return res.status(400).json({ success: false, message: "Enter a valid website URL." });
    }

    await pool.query(
      "UPDATE users SET first_name=?, last_name=?, bio=?, website=?, updated_at=NOW() WHERE id=?",
      [firstName, lastName, bio || null, website || null, req.userId]);
    res.json({ success: true, message: "Profile updated" });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.put("/api/users/password", auth, async (req, res) => {
  try {
    const currentPassword = String(req.body.current_password || "");
    const newPassword = String(req.body.new_password || "");
    if (!currentPassword || newPassword.length < 8)
      return res.status(400).json({ success: false, message: "Enter your current password and a new password of at least 8 characters." });
    const [rows] = await pool.query("SELECT password FROM users WHERE id=?", [req.userId]);
    if (!rows.length) return res.status(404).json({ message: "User not found" });
    const ok = await bcrypt.compare(currentPassword, rows[0].password);
    if (!ok) return res.status(400).json({ message: "Current password is incorrect" });
    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password=? WHERE id=?", [hash, req.userId]);
    res.json({ success: true, message: "Password updated" });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

// ============================================
//  FRIEND REQUESTS
// ============================================

// Account deletion: remove the account and all related records in one transaction.
app.delete("/api/users/me", auth, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const userId = req.userId;
    await connection.query("DELETE FROM messages WHERE sender_id=? OR receiver_id=?", [userId, userId]);
    await connection.query("DELETE FROM friend_requests WHERE sender_id=? OR receiver_id=?", [userId, userId]);
    await connection.query("DELETE FROM followers WHERE follower_id=? OR following_id=?", [userId, userId]);
    await connection.query("DELETE FROM post_views WHERE user_id=? OR post_id IN (SELECT id FROM posts WHERE user_id=?)", [userId, userId]);
    await connection.query("DELETE FROM likes WHERE user_id=? OR post_id IN (SELECT id FROM posts WHERE user_id=?)", [userId, userId]);
    await connection.query("DELETE FROM comments WHERE user_id=? OR post_id IN (SELECT id FROM posts WHERE user_id=?)", [userId, userId]);
    await connection.query("DELETE FROM sessions WHERE user_id=?", [userId]);
    await connection.query("DELETE FROM posts WHERE user_id=?", [userId]);
    await connection.query("DELETE FROM users WHERE id=?", [userId]);
    await connection.commit();
    res.json({ success: true, message: "Account deleted successfully." });
  } catch (error) {
    await connection.rollback();
    console.error("Account deletion failed:", error.message);
    res.status(500).json({ success: false, message: "Unable to delete account right now." });
  } finally {
    connection.release();
  }
});

app.post("/api/friend-requests", auth, async (req, res) => {
  try {
    const receiverId = Number(req.body.receiver_id);
    if (!Number.isInteger(receiverId) || receiverId < 1 || receiverId === req.userId)
      return res.status(400).json({ success: false, message: "Choose a valid user to send a friend request." });
    const [users] = await pool.query("SELECT id FROM users WHERE id=?", [receiverId]);
    if (!users.length) return res.status(404).json({ success: false, message: "User not found." });
    const [existing] = await pool.query(
      "SELECT id, status FROM friend_requests WHERE sender_id=? AND receiver_id=?",
      [req.userId, receiverId]);
    if (existing.length && existing[0].status !== "rejected")
      return res.status(409).json({ success: false, message: "A friend request already exists." });
    if (existing.length) {
      await pool.query(
        "UPDATE friend_requests SET status='pending', created_at=CURRENT_TIMESTAMP WHERE id=?",
        [existing[0].id]);
    } else {
      await pool.query(
        "INSERT INTO friend_requests (sender_id, receiver_id, status) VALUES (?,?,'pending')",
        [req.userId, receiverId]);
    }
    res.json({ success: true });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.put("/api/friend-requests/:id", auth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["accepted", "rejected"].includes(status))
      return res.status(400).json({ success: false, message: "Status must be accepted or rejected." });
    const [result] = await pool.query(
      "UPDATE friend_requests SET status=? WHERE id=? AND receiver_id=? AND status='pending'",
      [status, req.params.id, req.userId]);
    if (!result.affectedRows)
      return res.status(404).json({ success: false, message: "Pending friend request not found." });
    res.json({ success: true });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

// ============================================
//  MESSAGES
// ============================================

// ── Contacts: all users this person has chatted with ──
app.get("/api/messages/contacts", auth, async (req, res) => {
  try {
    const me = req.userId;
    const [rows] = await pool.query(`
      SELECT
        u.id, u.first_name, u.last_name, u.username,
        m.text       AS last_message,
        m.created_at AS last_time
      FROM (
        SELECT
          CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END AS other_id,
          MAX(id) AS last_msg_id
        FROM messages
        WHERE sender_id = ? OR receiver_id = ?
        GROUP BY other_id
      ) latest
      JOIN messages m ON m.id = latest.last_msg_id
      JOIN users    u ON u.id = latest.other_id
      ORDER BY m.created_at DESC
      LIMIT 20
    `, [me, me, me]);
    res.json(rows);
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

// ── Messages between two users ──
app.get("/api/messages/:userId", auth, async (req, res) => {
  try {
    const me    = req.userId;
    const other = parseInt(req.params.userId);
    const [rows] = await pool.query(`
      SELECT * FROM messages
      WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)
      ORDER BY created_at ASC LIMIT 100
    `, [me, other, other, me]);
    await pool.query("UPDATE messages SET is_read=1 WHERE sender_id=? AND receiver_id=?", [other, me]);
    res.json(rows);
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

app.post("/api/messages", auth, async (req, res) => {
  try {
    const receiverId = Number(req.body.receiver_id);
    const messageText = String(req.body.text || "").trim();
    if (!Number.isInteger(receiverId) || receiverId < 1 || receiverId === req.userId)
      return res.status(400).json({ success: false, message: "Choose a valid recipient." });
    if (!messageText || messageText.length > 2000)
      return res.status(400).json({ success: false, message: "Messages must contain 1–2000 characters." });
    const [recipients] = await pool.query("SELECT id FROM users WHERE id=?", [receiverId]);
    if (!recipients.length) return res.status(404).json({ success: false, message: "Recipient not found." });
    await pool.query("INSERT INTO messages (sender_id, receiver_id, text) VALUES (?,?,?)",
      [req.userId, receiverId, messageText]);
    res.json({ success: true });
  } catch (error) {
    console.error("API request failed:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
  }
});

// ── ✅ GET ALL USERS — for Discover page ──────
// Returns every user except the logged-in user,
// with their real follower count + whether you follow them
app.get("/api/users/all", auth, async (req, res) => {
  try {
    const me = req.userId;
    const [users] = await pool.query(`
      SELECT
        u.id,
        u.first_name,
        u.last_name,
        u.username,
        u.bio,
        (SELECT COUNT(*) FROM followers f WHERE f.following_id = u.id) AS followers_count,
        (SELECT COUNT(*) FROM followers f WHERE f.follower_id  = u.id) AS following_count,
        (SELECT COUNT(*) FROM followers f WHERE f.follower_id = ? AND f.following_id = u.id) AS is_following
      FROM users u
      WHERE u.id != ?
      ORDER BY followers_count DESC, u.first_name ASC
    `, [me, me]);

    // Convert is_following to boolean
    const result = users.map(u => ({ ...u, is_following: u.is_following > 0 }));
    res.json(result);
  } catch (error) {
    console.error("User discovery failed:", error.message);
    res.status(500).json({ success: false, message: "Unable to load users right now." });
  }
});

// ── Start only after database setup succeeds ──
async function startServer() {
  try {
    const connection = await pool.getConnection();
    connection.release();
    await ensureTables();
    app.listen(PORT, () => {
      console.log(`SocialPulse server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start SocialPulse. Check MySQL and .env settings:", error.message);
    process.exit(1);
  }
}

startServer();
