const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { category } = req.query;
  let sql = 'SELECT * FROM supplies ORDER BY created_at DESC';
  let params = [];
  
  if (category) {
    sql = 'SELECT * FROM supplies WHERE category = ? ORDER BY name';
    params = [category];
  }
  
  const supplies = db.prepare(sql).all(...params);
  res.json(supplies);
});

router.get('/categories', (req, res) => {
  const categories = db.prepare('SELECT DISTINCT category FROM supplies').all();
  res.json(categories.map(c => c.category));
});

router.get('/:id', (req, res) => {
  const supply = db.prepare('SELECT * FROM supplies WHERE id = ?').get(req.params.id);
  if (!supply) {
    return res.status(404).json({ error: '工具耗材不存在' });
  }
  res.json(supply);
});

router.post('/', (req, res) => {
  const { name, category, price, stock, unit } = req.body;
  
  if (!name || !category || !price) {
    return res.status(400).json({ error: '名称、分类和价格不能为空' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO supplies (name, category, price, stock, unit)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(name, category, price, stock || 0, unit || '个');
    res.json({ id: result.lastInsertRowid, ...req.body });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '名称已存在' });
    }
    return res.status(500).json({ error: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  const { name, category, price, stock, unit } = req.body;
  
  try {
    const stmt = db.prepare(`
      UPDATE supplies 
      SET name = ?, category = ?, price = ?, stock = ?, unit = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    const result = stmt.run(name, category, price, stock, unit || '个', req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: '工具耗材不存在' });
    }
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '名称已存在' });
    }
    return res.status(500).json({ error: '更新失败' });
  }
});

router.delete('/:id', (req, res) => {
  const stmt = db.prepare('DELETE FROM supplies WHERE id = ?');
  const result = stmt.run(req.params.id);
  
  if (result.changes === 0) {
    return res.status(404).json({ error: '工具耗材不存在' });
  }
  res.json({ message: '删除成功' });
});

module.exports = router;
