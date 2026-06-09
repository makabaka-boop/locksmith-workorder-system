const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const brands = db.prepare('SELECT * FROM lock_brands ORDER BY name').all();
  res.json(brands);
});

router.get('/:id', (req, res) => {
  const brand = db.prepare('SELECT * FROM lock_brands WHERE id = ?').get(req.params.id);
  if (!brand) {
    return res.status(404).json({ error: '锁芯品牌不存在' });
  }
  res.json(brand);
});

router.post('/', (req, res) => {
  const { name, description } = req.body;
  
  if (!name) {
    return res.status(400).json({ error: '品牌名称不能为空' });
  }

  try {
    const stmt = db.prepare('INSERT INTO lock_brands (name, description) VALUES (?, ?)');
    const result = stmt.run(name, description || '');
    res.json({ id: result.lastInsertRowid, name, description });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '品牌名称已存在' });
    }
    return res.status(500).json({ error: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  const { name, description } = req.body;
  
  try {
    const stmt = db.prepare('UPDATE lock_brands SET name = ?, description = ? WHERE id = ?');
    const result = stmt.run(name, description || '', req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: '锁芯品牌不存在' });
    }
    res.json({ id: req.params.id, name, description });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '品牌名称已存在' });
    }
    return res.status(500).json({ error: '更新失败' });
  }
});

router.delete('/:id', (req, res) => {
  const stmt = db.prepare('DELETE FROM lock_brands WHERE id = ?');
  const result = stmt.run(req.params.id);
  
  if (result.changes === 0) {
    return res.status(404).json({ error: '锁芯品牌不存在' });
  }
  res.json({ message: '删除成功' });
});

module.exports = router;
