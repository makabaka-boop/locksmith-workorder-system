const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');
const { validatePhoneWithMessage } = require('../utils/validators');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const { search } = req.query;
  let sql = 'SELECT * FROM customers ORDER BY created_at DESC';
  let params = [];
  
  if (search) {
    sql = 'SELECT * FROM customers WHERE name LIKE ? OR phone LIKE ? ORDER BY created_at DESC';
    params = [`%${search}%`, `%${search}%`];
  }
  
  const customers = db.prepare(sql).all(...params);
  res.json(customers);
});

router.get('/:id', (req, res) => {
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  if (!customer) {
    return res.status(404).json({ error: '客户不存在' });
  }
  res.json(customer);
});

router.post('/', (req, res) => {
  const { name, phone, address, id_card, notes } = req.body;
  
  if (!name || !phone) {
    return res.status(400).json({ error: '姓名和电话不能为空' });
  }

  const phoneValidation = validatePhoneWithMessage(phone);
  if (!phoneValidation.valid) {
    return res.status(400).json({ error: phoneValidation.message });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO customers (name, phone, address, id_card, notes)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(name, phone, address || '', id_card || '', notes || '');
    res.json({ id: result.lastInsertRowid, ...req.body });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '该电话已存在' });
    }
    return res.status(500).json({ error: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  const { name, phone, address, id_card, notes } = req.body;
  
  const phoneValidation = validatePhoneWithMessage(phone);
  if (!phoneValidation.valid) {
    return res.status(400).json({ error: phoneValidation.message });
  }

  try {
    const stmt = db.prepare(`
      UPDATE customers 
      SET name = ?, phone = ?, address = ?, id_card = ?, notes = ?
      WHERE id = ?
    `);
    const result = stmt.run(name, phone, address || '', id_card || '', notes || '', req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: '客户不存在' });
    }
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '该电话已存在' });
    }
    return res.status(500).json({ error: '更新失败' });
  }
});

router.delete('/:id', (req, res) => {
  const stmt = db.prepare('DELETE FROM customers WHERE id = ?');
  const result = stmt.run(req.params.id);
  
  if (result.changes === 0) {
    return res.status(404).json({ error: '客户不存在' });
  }
  res.json({ message: '删除成功' });
});

module.exports = router;
