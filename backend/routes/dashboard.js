const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/stats', (req, res) => {
  const lowStockBlanks = db.prepare(`
    SELECT id, model, name, stock, min_stock 
    FROM key_blanks 
    WHERE stock <= min_stock 
    ORDER BY stock ASC
  `).all();
  
  const orderTypeStats = db.prepare(`
    SELECT type, COUNT(*) as count 
    FROM work_orders 
    GROUP BY type
  `).all();
  
  const masterLoad = db.prepare(`
    SELECT 
      m.id, 
      m.name, 
      COUNT(wo.id) as pending_count,
      COUNT(CASE WHEN DATE(wo.appointment_time) = DATE('now') THEN 1 END) as today_count
    FROM masters m
    LEFT JOIN work_orders wo ON m.id = wo.master_id 
      AND wo.status NOT IN ('completed', 'cancelled')
    GROUP BY m.id, m.name
    ORDER BY pending_count DESC
  `).all();
  
  const timeoutOrders = db.prepare(`
    SELECT 
      wo.id, 
      wo.order_no, 
      wo.type, 
      wo.status,
      wo.appointment_time,
      wo.service_address,
      wo.customer_name,
      m.name as master_name,
      JULIANDAY('now') - JULIANDAY(wo.appointment_time) as hours_overdue
    FROM work_orders wo
    LEFT JOIN masters m ON wo.master_id = m.id
    WHERE wo.status NOT IN ('completed', 'cancelled')
      AND wo.appointment_time < DATETIME('now', '-1 hour')
    ORDER BY wo.appointment_time ASC
  `).all();
  
  const todayStats = db.prepare(`
    SELECT 
      COUNT(*) as total_today,
      COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_today,
      SUM(CASE WHEN status = 'completed' THEN total_fee ELSE 0 END) as revenue_today
    FROM work_orders 
    WHERE DATE(created_at) = DATE('now')
  `).get();
  
  const statusStats = db.prepare(`
    SELECT status, COUNT(*) as count 
    FROM work_orders 
    GROUP BY status
  `).all();
  
  res.json({
    lowStockBlanks,
    orderTypeStats,
    masterLoad,
    timeoutOrders,
    todayStats,
    statusStats
  });
});

module.exports = router;
