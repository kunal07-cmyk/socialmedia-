const mysql  = require('mysql2/promise');
const bcrypt = require('bcryptjs');

(async () => {
  try {
    const pool = mysql.createPool({
      host:     'localhost',
      user:     'root',
      password: 'admin123',
      database: 'socialpulse'
    });

    const hash = await bcrypt.hash('demo1234', 10);

    await pool.query(
      "UPDATE users SET password = ? WHERE email IN ('demo@socialpulse.com', 'admin@socialpulse.com')",
      [hash]
    );

    console.log('✅ Password reset! Login with demo@socialpulse.com / demo1234');
    process.exit(0);
  } catch (e) {
    console.error('❌ Error:', e.message);
    process.exit(1);
  }
})();