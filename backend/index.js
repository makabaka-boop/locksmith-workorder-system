const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/auth');
const keyBlanksRoutes = require('./routes/keyBlanks');
const lockBrandsRoutes = require('./routes/lockBrands');
const suppliesRoutes = require('./routes/supplies');
const customersRoutes = require('./routes/customers');
const mastersRoutes = require('./routes/masters');
const workOrdersRoutes = require('./routes/workOrders');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = 8049;

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/key-blanks', keyBlanksRoutes);
app.use('/api/lock-brands', lockBrandsRoutes);
app.use('/api/supplies', suppliesRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/masters', mastersRoutes);
app.use('/api/work-orders', workOrdersRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '锁匠工单管理系统 API 运行正常' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log(`API 文档: http://localhost:${PORT}/api/health`);
});
