const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { lowStock } = req.query;
  let sql = 'SELECT * FROM key_blanks ORDER BY created_at DESC';
  let params = [];
  
  if (lowStock === 'true') {
    sql = 'SELECT * FROM key_blanks WHERE stock <= min_stock ORDER BY stock ASC';
  }
  
  const blanks = db.prepare(sql).all(...params);
  res.json(blanks);
});

router.get('/:id', (req, res) => {
  const blank = db.prepare('SELECT * FROM key_blanks WHERE id = ?').get(req.params.id);
  if (!blank) {
    return res.status(404).json({ error: '钥匙胚料不存在' });
  }
  res.json(blank);
});

router.post('/', (req, res) => {
  const { model, name, brand, price, stock, min_stock, description } = req.body;
  
  if (!model || !name || !price) {
    return res.status(400).json({ error: '型号、名称和价格不能为空' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO key_blanks (model, name, brand, price, stock, min_stock, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(model, name, brand || '', price, stock || 0, min_stock || 5, description || '');
    res.json({ id: result.lastInsertRowid, ...req.body });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '型号已存在' });
    }
    return res.status(500).json({ error: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  const { model, name, brand, price, stock, min_stock, description } = req.body;
  
  try {
    const stmt = db.prepare(`
      UPDATE key_blanks 
      SET model = ?, name = ?, brand = ?, price = ?, stock = ?, min_stock = ?, description = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    const result = stmt.run(model, name, brand || '', price, stock, min_stock || 5, description || '', req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: '钥匙胚料不存在' });
    }
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '型号已存在' });
    }
    return res.status(500).json({ error: '更新失败' });
  }
});

router.delete('/:id', (req, res) => {
  const stmt = db.prepare('DELETE FROM key_blanks WHERE id = ?');
  const result = stmt.run(req.params.id);
  
  if (result.changes === 0) {
    return res.status(404).json({ error: '钥匙胚料不存在' });
  }
  res.json({ message: '删除成功' });
});

module.exports = router;
