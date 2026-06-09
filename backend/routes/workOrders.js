const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');
const { validatePhoneWithMessage } = require('../utils/validators');

const router = express.Router();

router.use(authenticateToken);

function generateOrderNo() {
  const date = new Date();
  const prefix = 'WO' + date.getFullYear().toString().slice(-2) + 
    (date.getMonth() + 1).toString().padStart(2, '0') + 
    date.getDate().toString().padStart(2, '0');
  
  const stmt = db.prepare('SELECT MAX(order_no) as max_no FROM work_orders WHERE order_no LIKE ?');
  const result = stmt.get(prefix + '%');
  
  if (result.max_no) {
    const seq = parseInt(result.max_no.slice(-4)) + 1;
    return prefix + seq.toString().padStart(4, '0');
  }
  return prefix + '0001';
}

function formatDateTimeForSql(date) {
  const pad = (value) => value.toString().padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function checkMasterConflict(masterId, appointmentTime, excludeOrderId = null) {
  const appointment = new Date(appointmentTime);
  if (Number.isNaN(appointment.getTime())) {
    return false;
  }

  const startTime = new Date(appointment.getTime() - 30 * 60000);
  const endTime = new Date(appointment.getTime() + 30 * 60000);
  
  let sql = `
    SELECT COUNT(*) as count 
    FROM work_orders 
    WHERE master_id = ? 
    AND status NOT IN ('completed', 'cancelled')
    AND datetime(appointment_time) BETWEEN datetime(?) AND datetime(?)
  `;
  let params = [
    masterId,
    formatDateTimeForSql(startTime),
    formatDateTimeForSql(endTime)
  ];
  
  if (excludeOrderId) {
    sql += ' AND id != ?';
    params.push(excludeOrderId);
  }
  
  const result = db.prepare(sql).get(...params);
  return result.count > 0;
}

router.get('/', (req, res) => {
  const { status, type, master_id, date_from, date_to, search } = req.query;
  let sql = `
    SELECT wo.*, 
           m.name as master_name,
           kb.name as key_blank_name,
           lb.name as lock_brand_name
    FROM work_orders wo
    LEFT JOIN masters m ON wo.master_id = m.id
    LEFT JOIN key_blanks kb ON wo.key_blank_id = kb.id
    LEFT JOIN lock_brands lb ON wo.lock_brand_id = lb.id
    WHERE 1=1
  `;
  let params = [];
  
  if (status) {
    sql += ' AND wo.status = ?';
    params.push(status);
  }
  if (type) {
    sql += ' AND wo.type = ?';
    params.push(type);
  }
  if (master_id) {
    sql += ' AND wo.master_id = ?';
    params.push(master_id);
  }
  if (date_from) {
    sql += ' AND DATE(wo.appointment_time) >= ?';
    params.push(date_from);
  }
  if (date_to) {
    sql += ' AND DATE(wo.appointment_time) <= ?';
    params.push(date_to);
  }
  if (search) {
    sql += ' AND (wo.order_no LIKE ? OR wo.customer_name LIKE ? OR wo.customer_phone LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  
  sql += ' ORDER BY wo.appointment_time DESC';
  
  const orders = db.prepare(sql).all(...params);
  res.json(orders);
});

router.get('/:id', (req, res) => {
  const order = db.prepare(`
    SELECT wo.*, 
           m.name as master_name,
           kb.name as key_blank_name,
           lb.name as lock_brand_name
    FROM work_orders wo
    LEFT JOIN masters m ON wo.master_id = m.id
    LEFT JOIN key_blanks kb ON wo.key_blank_id = kb.id
    LEFT JOIN lock_brands lb ON wo.lock_brand_id = lb.id
    WHERE wo.id = ?
  `).get(req.params.id);
  
  if (!order) {
    return res.status(404).json({ error: '工单不存在' });
  }
  res.json(order);
});

router.post('/', (req, res) => {
  const {
    type, customer_id, customer_name, customer_phone, service_address,
    appointment_time, master_id, lock_brand_id, key_blank_id,
    materials, labor_fee, material_fee, total_fee, security_notes, service_notes
  } = req.body;
  
  if (!type || !service_address || !appointment_time) {
    return res.status(400).json({ error: '工单类型、服务地址和预约时间不能为空' });
  }
  
  if (customer_phone) {
    const phoneValidation = validatePhoneWithMessage(customer_phone);
    if (!phoneValidation.valid) {
      return res.status(400).json({ error: phoneValidation.message });
    }
  }
  
  if (master_id && checkMasterConflict(master_id, appointment_time)) {
    return res.status(400).json({ error: '该师傅在此时间段已有预约，请选择其他时间或师傅' });
  }
  
  const order_no = generateOrderNo();
  
  try {
    const stmt = db.prepare(`
      INSERT INTO work_orders (
        order_no, type, status, customer_id, customer_name, customer_phone,
        service_address, appointment_time, master_id, lock_brand_id, key_blank_id,
        materials, labor_fee, material_fee, total_fee, security_notes, service_notes, created_by
      ) VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      order_no, type, customer_id || null, customer_name || '', customer_phone || '',
      service_address, appointment_time, master_id || null, lock_brand_id || null, key_blank_id || null,
      materials || '', labor_fee || 0, material_fee || 0, total_fee || 0,
      security_notes || '', service_notes || '', req.user.id
    );
    
    res.json({ id: result.lastInsertRowid, order_no, ...req.body, status: 'pending' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: '创建工单失败' });
  }
});

router.put('/:id', (req, res) => {
  const {
    type, customer_id, customer_name, customer_phone, service_address,
    appointment_time, master_id, lock_brand_id, key_blank_id,
    materials, labor_fee, material_fee, total_fee, security_notes, service_notes
  } = req.body;
  
  const existingOrder = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(req.params.id);
  if (!existingOrder) {
    return res.status(404).json({ error: '工单不存在' });
  }
  
  if (customer_phone) {
    const phoneValidation = validatePhoneWithMessage(customer_phone);
    if (!phoneValidation.valid) {
      return res.status(400).json({ error: phoneValidation.message });
    }
  }
  
  if (master_id && appointment_time && checkMasterConflict(master_id, appointment_time, req.params.id)) {
    return res.status(400).json({ error: '该师傅在此时间段已有预约，请选择其他时间或师傅' });
  }
  
  try {
    const stmt = db.prepare(`
      UPDATE work_orders SET
        type = ?, customer_id = ?, customer_name = ?, customer_phone = ?,
        service_address = ?, appointment_time = ?, master_id = ?, lock_brand_id = ?, key_blank_id = ?,
        materials = ?, labor_fee = ?, material_fee = ?, total_fee = ?,
        security_notes = ?, service_notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(
      type, customer_id || null, customer_name || '', customer_phone || '',
      service_address, appointment_time, master_id || null, lock_brand_id || null, key_blank_id || null,
      materials || '', labor_fee || 0, material_fee || 0, total_fee || 0,
      security_notes || '', service_notes || '', req.params.id
    );
    
    res.json({ id: req.params.id, ...req.body });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: '更新工单失败' });
  }
});

router.patch('/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'assigned', 'in_progress', 'pending_payment', 'completed', 'cancelled'];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: '无效的工单状态' });
  }
  
  const existingOrder = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(req.params.id);
  if (!existingOrder) {
    return res.status(404).json({ error: '工单不存在' });
  }
  
  if (status === 'assigned' && !existingOrder.master_id) {
    return res.status(400).json({ error: '请先为工单指派师傅后再标记为已派单' });
  }
  
  if (status === 'in_progress' && !existingOrder.master_id) {
    return res.status(400).json({ error: '请先为工单指派师傅后再开始服务' });
  }
  
  let updates = { status };
  if (status === 'in_progress') {
    updates.start_time = new Date().toISOString();
  } else if (status === 'completed' || status === 'cancelled') {
    updates.end_time = new Date().toISOString();
  }
  
  try {
    const stmt = db.prepare(`
      UPDATE work_orders 
      SET status = ?, start_time = COALESCE(?, start_time), end_time = COALESCE(?, end_time), updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    stmt.run(status, updates.start_time || null, updates.end_time || null, req.params.id);
    
    res.json({ id: req.params.id, status, ...updates });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: '更新状态失败' });
  }
});

router.delete('/:id', (req, res) => {
  const stmt = db.prepare('DELETE FROM work_orders WHERE id = ?');
  const result = stmt.run(req.params.id);
  
  if (result.changes === 0) {
    return res.status(404).json({ error: '工单不存在' });
  }
  res.json({ message: '删除成功' });
});

router.post('/check-conflict', (req, res) => {
  const { master_id, appointment_time, order_id } = req.body;
  
  if (!master_id || !appointment_time) {
    return res.status(400).json({ error: '师傅ID和预约时间不能为空' });
  }
  
  const hasConflict = checkMasterConflict(master_id, appointment_time, order_id);
  res.json({ hasConflict });
});

module.exports = router;
