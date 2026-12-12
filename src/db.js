// Підключення до PostgreSQL. Усі параметри беруться зі змінних середовища (.env).
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Усі запити параметризовані ($1, $2 ...) — жодної конкатенації рядків
const items = {
  async create(name, description, photoFile, photoMime) {
    const { rows } = await pool.query(
      `INSERT INTO inventory (name, description, photo_file, photo_mime)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, description, photoFile, photoMime]
    );
    return rows[0];
  },

  async findAll() {
    const { rows } = await pool.query('SELECT * FROM inventory ORDER BY id');
    return rows;
  },

  async findById(id) {
    const { rows } = await pool.query('SELECT * FROM inventory WHERE id = $1', [id]);
    return rows[0] || null;
  },

  async updateText(id, name, description) {
    // COALESCE: якщо поле не передали (null) — залишаємо старе значення
    const { rows } = await pool.query(
      `UPDATE inventory
          SET name = COALESCE($2, name),
              description = COALESCE($3, description)
        WHERE id = $1 RETURNING *`,
      [id, name, description]
    );
    return rows[0] || null;
  },

  async updatePhoto(id, photoFile, photoMime) {
    const { rows } = await pool.query(
      'UPDATE inventory SET photo_file = $2, photo_mime = $3 WHERE id = $1 RETURNING *',
      [id, photoFile, photoMime]
    );
    return rows[0] || null;
  },

  async remove(id) {
    const { rows } = await pool.query('DELETE FROM inventory WHERE id = $1 RETURNING *', [id]);
    return rows[0] || null;
  },
};

module.exports = { pool, items };
