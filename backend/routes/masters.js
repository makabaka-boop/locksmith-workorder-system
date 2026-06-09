const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');
const { validatePhoneWithMessage } = require('../utils/validators');

const router = express.Router();

router.use(authenticateToken);

router.get('/', (req, res) => {
  const masters = db.prepare('SELECT * FROM masters ORDER BY name').all();
  res.json(masters);
});

router.get('/:id/schedule', (req, res) => {
  const { date } = req.query;
  let sql = `
    SELECT id, order_no, type, status, appointment_time, service_address, customer_name
    FROM work_orders 
    WHERE master_id = ? AND status NOT IN ('completed', 'cancelled')
  `;
  let params = [req.params.id];
  
  if (date) {
    sql += ' AND DATE(appointment_time) = ?';
    params.push(date);
  }
  
  sql += ' ORDER BY appointment_time';
  
  const schedule = db.prepare(sql).all(...params);
  res.json(schedule);
});

router.get('/:id', (req, res) => {
  const master = db.prepare('SELECT * FROM masters WHERE id = ?').get(req.params.id);
  if (!master) {
    return res.status(404).json({ error: '师傅不存在' });
  }
  res.json(master);
});

router.post('/', (req, res) => {
  const { name, phone, status, skills } = req.body;
  
  if (!name || !phone) {
    return res.status(400).json({ error: '姓名和电话不能为空' });
  }

  const phoneValidation = validatePhoneWithMessage(phone);
  if (!phoneValidation.valid) {
    return res.status(400).json({ error: phoneValidation.message });
  }

  try {
    const stmt = db.prepare('INSERT INTO masters (name, phone, status, skills) VALUES (?, ?, ?, ?)');
    const result = stmt.run(name, phone, status || 'active', skills || '');
    res.json({ id: result.lastInsertRowid, ...req.body });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: '该电话已存在' });
    }
    return res.status(500).json({ error: '创建失败' });
  }
});

router.put('/:id', (req, res) => {
  const { name, phone, status, skills } = req.body;
  
  const phoneValidation = validatePhoneWithMessage(phone);
  if (!phoneValidation.valid) {
    return res.status(400).json({ error: phoneValidation.message });
  }

  try {
    const stmt = db.prepare('UPDATE masters SET name = ?, phone = ?, status = ?, skills = ? WHERE id = ?');
    const result = stmt.run(name, phone, status || 'active', skills || '', req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: '师傅不存在' });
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
  const orderCount = db.prepare(
    'SELECT COUNT(*) as count FROM work_orders WHERE master_id = ?'
  ).get(req.params.id);
  
  if (orderCount.count > 0) {
    return res.status(400).json({ 
      error: `该师傅关联了 ${orderCount.count} 个工单，无法删除。请先处理相关工单或将工单指派给其他师傅。` 
    });
  }
  
  const stmt = db.prepare('DELETE FROM masters WHERE id = ?');
  const result = stmt.run(req.params.id);
  
  if (result.changes === 0) {
    return res.status(404).json({ error: '师傅不存在' });
  }
  res.json({ message: '删除成功' });
});

module.exports = router;
