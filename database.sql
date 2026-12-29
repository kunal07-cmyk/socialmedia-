

CREATE DATABASE IF NOT EXISTS socialpulse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE socialpulse;


CREATE TABLE IF NOT EXISTS users (
  id           INT          AUTO_INCREMENT PRIMARY KEY,
  first_name   VARCHAR(50)  NOT NULL,
  last_name    VARCHAR(50)  NOT NULL,
  email        VARCHAR(150) NOT NULL UNIQUE,
  username     VARCHAR(50)  NOT NULL UNIQUE,
  password     VARCHAR(255) NOT NULL,           -- bcrypt hashed
  bio          TEXT         DEFAULT NULL,
  website      VARCHAR(255) DEFAULT NULL,
  profile_pic  LONGTEXT DEFAULT NULL,
  is_public    TINYINT(1)   DEFAULT 1,          -- 1 = public, 0 = private
  two_fa       TINYINT(1)   DEFAULT 0,
  notif_likes    TINYINT(1) DEFAULT 1,
  notif_comments TINYINT(1) DEFAULT 1,
  notif_weekly   TINYINT(1) DEFAULT 0,
  created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS posts (
  id          INT           AUTO_INCREMENT PRIMARY KEY,
  user_id     INT           NOT NULL,
  content     TEXT          NOT NULL,
  image_url   LONGTEXT      DEFAULT NULL,       -- base64 or file URL
  view_count  INT           NOT NULL DEFAULT 0,
  created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS likes (
  id         INT  AUTO_INCREMENT PRIMARY KEY,
  user_id    INT  NOT NULL,
  post_id    INT  NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  UNIQUE KEY unique_like (user_id, post_id),    -- prevents double-liking
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comments (
  id         INT   AUTO_INCREMENT PRIMARY KEY,
  post_id    INT   NOT NULL,
  user_id    INT   NOT NULL,
  text       TEXT  NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS messages (
  id          INT  AUTO_INCREMENT PRIMARY KEY,
  sender_id   INT  NOT NULL,
  receiver_id INT  NOT NULL,
  text        TEXT NOT NULL,
  is_read     TINYINT(1) DEFAULT 0,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (sender_id)   REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sessions (
  id         INT          AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NOT NULL,
  token      VARCHAR(500) NOT NULL,
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME     NOT NULL,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS followers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  follower_id INT NOT NULL,
  following_id INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_follow (follower_id, following_id),
  FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS friend_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sender_id INT NOT NULL,
  receiver_id INT NOT NULL,
  status ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_request (sender_id, receiver_id),
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS post_views (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_post_view (post_id, user_id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

INSERT INTO users (first_name, last_name, email, username, password) VALUES
  ('Demo',  'User',  'demo@socialpulse.com',  'demouser',  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
  ('Admin', 'User',  'admin@socialpulse.com', 'adminuser', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');


INSERT INTO posts (user_id, content) VALUES
  (1, '🚀 Welcome to SocialPulse! This is a demo post from the Demo User account.'),
  (2, '📊 Admin here! The dashboard is fully functional. Try liking and commenting on posts.');

INSERT INTO likes (user_id, post_id) VALUES (2, 1);


INSERT INTO comments (post_id, user_id, text) VALUES
  (1, 2, 'Great first post! Welcome to the platform.');


SELECT 'USERS' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL
SELECT 'POSTS',    COUNT(*) FROM posts
UNION ALL
SELECT 'LIKES',    COUNT(*) FROM likes
UNION ALL
SELECT 'COMMENTS', COUNT(*) FROM comments;

