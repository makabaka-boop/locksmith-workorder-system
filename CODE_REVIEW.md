# 锁匠工单管理系统 — 代码理解与梳理文档

> 本文基于仓库 `locksmith-workorder-system` 当前代码状态梳理，目的是帮助新同学/维护者快速建立全局视图，并指出关键业务规则、前后端协作方式与潜在风险点。

---

## 一、整体架构与目录结构

项目采用前后端分离的单仓多目录结构：

- **后端**：Node.js + Express 5 + better-sqlite3（嵌入式 SQLite，文件 `backend/locksmith.db`），鉴权使用 `jsonwebtoken`，密码使用 `bcryptjs` 哈希。运行端口 **8049**。
- **前端**：React 18 + Vite + react-router-dom 6 + axios + Chart.js（react-chartjs-2）+ Tailwind CSS。开发端口 **8849**，通过 Vite 代理把 `/api` 转发到后端。
- **数据库**：单一 SQLite 文件，开启 `WAL` 与外键约束，启动时自动建表并植入种子数据（管理员、店员、师傅、品牌、胚料、耗材）。

目录结构概览：

- 后端：[backend/index.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/index.js)、[backend/database.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/database.js)、[backend/middleware/auth.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/middleware/auth.js)、[backend/utils/validators.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/utils/validators.js)、`backend/routes/*.js`。
- 前端：[frontend/src/main.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/main.jsx)、[frontend/src/App.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/App.jsx)、`frontend/src/pages/*`、`frontend/src/components/*`、`frontend/src/utils/*`、[frontend/src/context/AuthContext.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/context/AuthContext.jsx)。
- 代理与端口：[frontend/vite.config.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/vite.config.js)。

---

## 二、前后端职责划分

| 维度 | 后端 (Express) | 前端 (React) |
| --- | --- | --- |
| 数据存储 | SQLite，全部业务表与索引在 `initDatabase` 中创建 | localStorage 仅存 `token`、`user` |
| 鉴权 | JWT 签发与校验，密码 bcrypt | 登录态由 `AuthContext` 维护，axios 请求拦截器注入 `Authorization` |
| 业务规则 | 工单状态校验、师傅冲突校验、手机号校验、关联删除拦截 | 表单实时校验、状态流转按钮控制、二次确认弹窗 |
| 接口聚合 | RESTful + 一个统计聚合接口 `/api/dashboard/stats` | 通过 [api.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/api.js) 封装的 `xxxAPI` 模块按页面调用 |
| 视图渲染 | 无（纯 JSON API） | 所有页面、看板、筛选、Modal、Toast |

---

## 三、登录鉴权流程

1. **登录**：前端 [Login.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Login.jsx) → `AuthContext.login` → `POST /api/auth/login`。
2. **后端校验**：[auth.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/auth.js#L9-L43) 查询 `users` 表，`bcrypt.compareSync` 校验密码后用 `JWT_SECRET` 签发 24h 有效期的 token，返回 `{ token, user }`。
3. **前端持久化**：token 与 user 存入 `localStorage`，`useState` 同步到 `AuthContext`，[ProtectedRoute.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/ProtectedRoute.jsx) 守卫所有业务页面。
4. **请求注入**：[api.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/api.js#L8-L19) 在 axios 请求拦截器中自动追加 `Authorization: Bearer <token>`；响应拦截器统一处理 401，强制跳回 `/login`。
5. **后端鉴权**：除 `/api/auth/*` 外，所有业务路由 (`workOrders`, `masters`, `customers`, `keyBlanks`, `lockBrands`, `supplies`, `dashboard`) 均通过 [authenticateToken](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/middleware/auth.js#L5-L20) 验证 JWT，并把 `user` 注入 `req.user`。
6. **会话恢复**：[AuthContext.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/context/AuthContext.jsx#L10-L29) 在 mount 时调用 `/api/auth/profile` 刷新 user；失败则清空登录态。

测试账号（来自 `database.js` 种子数据）：
- 管理员：`admin / admin123`
- 店员：`clerk / clerk123`

---

## 四、数据存储与表设计

详见 [database.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/database.js#L11-L106)。

| 表 | 关键字段 | 说明 |
| --- | --- | --- |
| `users` | `username` UNIQUE, `password`, `role`('admin'/'clerk') | 系统用户，仅用于登录；前端没有展示 admin/clerk 区别的功能 |
| `key_blanks` | `model` UNIQUE, `name`, `brand`, `price`, `stock`, `min_stock` | 钥匙胚料，库存预警以 `stock <= min_stock` 触发 |
| `lock_brands` | `name` UNIQUE | 锁芯品牌字典 |
| `supplies` | `name` UNIQUE, `category`, `price`, `stock`, `unit` | 工具/耗材，**没有** `min_stock` 字段，看板未对耗材做预警 |
| `customers` | `name`, `phone` UNIQUE, `address`, `id_card`, `notes` | 客户档案，phone 全局唯一 |
| `masters` | `name`, `phone` UNIQUE, `status`('active'/...), `skills` | 师傅档案，删除前会校验是否存在关联工单 |
| `work_orders` | `order_no` UNIQUE, `type`, `status`, 客户冗余字段, `appointment_time`, 各种外键, 费用字段, `start_time`/`end_time` | 工单主表，含三个索引：`master_id`、`status`、`appointment_time` |

值得注意：`work_orders` 同时保存 `customer_id`（外键）与 `customer_name/customer_phone`（冗余），便于客户被删后仍保留快照；外键 `ON DELETE` 行为未显式声明，默认 `NO ACTION`。

---

## 五、页面与接口对应关系

| 前端路由 | 页面 | 主要接口 |
| --- | --- | --- |
| `/login` | [Login.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Login.jsx) | `POST /api/auth/login` |
| `/` | [Dashboard.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Dashboard.jsx) | `GET /api/dashboard/stats` |
| `/work-orders` | [WorkOrders.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/WorkOrders.jsx) | `GET/POST/PUT/DELETE /api/work-orders`、`PATCH /api/work-orders/:id/status`、`POST /api/work-orders/check-conflict`，并在加载时并行拉取 masters/customers/key-blanks/lock-brands |
| `/key-blanks` | [KeyBlanks.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/KeyBlanks.jsx) | `/api/key-blanks` CRUD（支持 `?lowStock=true`） |
| `/lock-brands` | [LockBrands.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/LockBrands.jsx) | `/api/lock-brands` CRUD |
| `/supplies` | [Supplies.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Supplies.jsx) | `/api/supplies` CRUD + `/categories` |
| `/customers` | [Customers.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Customers.jsx) | `/api/customers` CRUD（支持 `?search=`） |
| `/masters` | [Masters.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Masters.jsx) | `/api/masters` CRUD + `/:id/schedule` |

接口聚合在 [frontend/src/utils/api.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/api.js)，按资源分组导出 `authAPI / keyBlanksAPI / lockBrandsAPI / suppliesAPI / customersAPI / mastersAPI / workOrdersAPI / dashboardAPI`，方便页面解耦使用。

---

## 六、工单全生命周期

工单是系统核心，全部逻辑在 [backend/routes/workOrders.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/workOrders.js) 与 [frontend/src/pages/WorkOrders.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/WorkOrders.jsx)。

### 6.1 状态机

合法状态（见 [workOrders.js#L224](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/workOrders.js#L222-L228)）：

```
pending（待确认）→ assigned（已派单）→ in_progress（服务中）→ pending_payment（待收款）→ completed（已完成）
                                                                                          ↘ cancelled（已取消，任意非终态可取消）
```

- 后端 `PATCH /:id/status`：
  - 校验 `status` 在白名单内；
  - `assigned`/`in_progress` 必须先有 `master_id`，否则拒绝；
  - `in_progress` 写入 `start_time`，`completed`/`cancelled` 写入 `end_time`；
  - 使用 `COALESCE(?, start_time)` 保证不覆盖已有时间。
- 前端 [getNextStatus](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/WorkOrders.jsx#L250-L261) 顺序推进 `pending → … → completed`，未指派师傅时不返回 `assigned`/`in_progress`，按钮自动隐藏；同时所有非终态都展示「取消」按钮，并在点击时通过 [ConfirmModal](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/ConfirmModal.jsx) 二次确认。

### 6.2 创建流程

1. 前端弹出 Modal 表单：必填工单类型、服务地址、预约时间，可选客户、师傅、锁芯品牌、钥匙胚料、费用、备注等。
2. 选择已有客户时 [handleCustomerChange](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/WorkOrders.jsx#L213-L224) 自动回填姓名、电话、地址。
3. 表单内 `useEffect` 监听 `master_id`/`appointment_time` 变更触发 `POST /work-orders/check-conflict` 实时校验冲突；监听 `customer_phone` 实时校验手机号。
4. 提交时再次执行手机号 + 冲突校验，全部通过后 `POST /api/work-orders`。
5. 后端 [generateOrderNo](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/workOrders.js#L10-L24) 按 `WO + YYMMDD + 4位序号` 生成单号；初始状态 `pending`，记录 `created_by = req.user.id`。

### 6.3 查询与筛选

`GET /api/work-orders` 支持 `status / type / master_id / date_from / date_to / search` 组合筛选（见 [workOrders.js#L63-L107](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/workOrders.js#L63-L107)），`search` 模糊匹配工单号、客户名、客户电话；联表带出师傅名、胚料名、品牌名；按预约时间倒序。

### 6.4 编辑与指派

- `PUT /:id` 重新校验手机号与冲突（排除自身 ID），更新除 `status`/`order_no` 外的全部字段。
- 「指派师傅」实际就是编辑工单的 `master_id` 字段，没有独立接口；前端在表单中过滤 `status === 'active'` 的师傅。

### 6.5 完成与取消

- 完成：在状态流末端通过 `PATCH /:id/status` 设为 `completed`，写入 `end_time`，进入今日营收统计 (`SUM(total_fee WHERE status='completed')`)。
- 取消：任意非终态可设为 `cancelled`，同样写入 `end_time`；冲突校验时已取消/已完成工单不计入。

### 6.6 删除

`DELETE /:id` 直接物理删除工单，无软删除/审计。

---

## 七、关键业务规则

### 7.1 预约时间冲突校验

[checkMasterConflict](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/workOrders.js#L32-L61) 的核心逻辑：

- 以候选 `appointment_time` 为中心，**前后各 30 分钟（共 1 小时窗口）**视为冲突；
- 仅统计 `status NOT IN ('completed','cancelled')` 的工单；
- 编辑时通过 `excludeOrderId` 排除自身；
- 创建/更新时若 `master_id && checkMasterConflict(...)` 命中则返回 400，前端在 Modal 内联提示。

独立接口 `POST /api/work-orders/check-conflict` 让前端在编辑过程中实时校验，并禁用「保存」按钮（`disabled={!!conflictError || !!phoneError}`）。

### 7.2 手机号校验

前后端共享同一正则 `^1[3-9]\d{9}$`，分别在：
- 后端 [validators.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/utils/validators.js)，被 `customers / masters / workOrders` 路由调用；
- 前端 [validators.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/validators.js)，被 `WorkOrders / Masters / Customers` 表单实时调用。

策略：客户和师傅手机号必填且唯一；工单中的客户电话仅在填写时校验（允许空，便于无客户档案的临时工单）。

### 7.3 库存预警

- 字段：`key_blanks.stock` 与 `key_blanks.min_stock`；
- 接口：`GET /api/key-blanks?lowStock=true` 返回低库存胚料；`GET /api/dashboard/stats.lowStockBlanks` 同样筛选 `stock <= min_stock`；
- 前端：仪表盘卡片直接展示低库存条目数量与列表（[Dashboard.jsx#L77-L91](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Dashboard.jsx#L77-L91)）。
- ⚠️ `supplies` 表没有 `min_stock`，目前耗材没有库存预警；同时整个系统**没有出库扣减逻辑**——工单选用胚料只在 `materials/key_blank_id` 中记录，库存数字需手动维护。

### 7.4 统计看板

`GET /api/dashboard/stats` 一次性聚合返回（[dashboard.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/dashboard.js)）：

- `lowStockBlanks`：低库存胚料；
- `orderTypeStats`：按 `type` 分组工单数（饼图）；
- `masterLoad`：每位师傅的待处理工单数与「今日工单」数（按 `appointment_time` 当日）；
- `timeoutOrders`：未完成且 `appointment_time < now - 1h` 的工单，附 `hours_overdue`（用 JULIANDAY 差值，单位实际是「天」，前端用 `* 24` 换算成小时，见 [Dashboard.jsx#L167](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/pages/Dashboard.jsx#L167)）；
- `todayStats`：当日新建工单数、完成数、营收（`SUM(total_fee WHERE status='completed')`）；
- `statusStats`：按状态分组（前端目前未渲染该字段）。

### 7.5 关联删除保护

- 师傅删除：[masters.js#L91-L109](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/masters.js#L91-L109) 若存在任何关联工单（无论状态）就拒绝。
- 客户/品牌/胚料/耗材删除：**未做关联保护**，直接删除可能造成工单的外键引用悬空（FK 默认 NO ACTION，存在引用时数据库会报错抛 500，但前端没有友好的提示）。

---

## 八、前端基础设施

- **API 封装**：[api.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/api.js)。统一 `baseURL: '/api'`、10s timeout、token 注入、401 全局拦截。
- **业务字典**：[helpers.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/helpers.js) 集中维护 `orderStatusMap / orderTypeMap` 与 `formatDateTime / formatCurrency`，前端样式由 `status-xxx`、`type-xxx` 类名驱动（在 [index.css](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/index.css) 中定义）。
- **通用组件**：[Modal.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/Modal.jsx)、[ConfirmModal.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/ConfirmModal.jsx)、[Toast.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/Toast.jsx)（通过 `ToastProvider/useToast` 全局可用）、[Layout.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/Layout.jsx) 顶栏 + 左侧菜单。
- **路由**：[App.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/App.jsx) 集中声明，业务页面被 `ProtectedRoute + Layout` 包裹。

---

## 九、关键调用链速览

```
登录：
  Login.jsx ─► AuthContext.login ─► axios POST /api/auth/login
              └► 后端 routes/auth.js ─► users 表 + bcrypt + jwt.sign
              └► localStorage 存 token/user

新建工单：
  WorkOrders.jsx ─► workOrdersAPI.checkConflict (实时)
                ─► workOrdersAPI.create
                       └► routes/workOrders.js
                              ├─ validatePhoneWithMessage
                              ├─ checkMasterConflict (±30 分钟)
                              ├─ generateOrderNo (WO+YYMMDD+seq)
                              └─ INSERT work_orders

仪表盘：
  Dashboard.jsx ─► dashboardAPI.getStats
                       └► 单接口聚合 6 项 SQL，返回 JSON
```

---

## 十、风险点与可优化方向

### 10.1 安全风险

- **JWT 密钥硬编码**：[middleware/auth.js#L3](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/middleware/auth.js#L3) 中 `JWT_SECRET` 写死在源码里，且无环境变量降级；建议改成 `process.env.JWT_SECRET` 并提供 `.env`。
- **CORS 全开**：[index.js#L17](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/index.js#L17) 直接 `app.use(cors())` 允许所有来源，生产应限制 origin。
- **角色未启用**：`users.role` 已有 `admin/clerk`，但所有路由都只做 `authenticateToken`，没有 RBAC；店员理论上可以删除师傅、删除工单。
- **token 存 localStorage**：易受 XSS 影响；如果未来集成富文本/外链可考虑迁移到 HttpOnly Cookie。
- **缺少注册/改密接口**：默认账号永远存在且密码固定；首次部署后管理员无法在系统内修改密码。
- **审计日志缺失**：工单状态变更、删除、用户操作都无日志记录。

### 10.2 业务规则风险

- **冲突窗口固定 30 分钟**：不同工单类型实际耗时差异很大（开锁 vs 换锁芯），建议改为 `type → 默认时长` 的配置，或允许在工单上录入预计时长。
- **客户/品牌/胚料的删除未保护**：可能导致工单 FK 悬空或 SQL 抛错；建议加引用计数校验或软删除。
- **库存不会自动扣减**：工单完成后 `key_blank_id`/`materials` 仅是描述字段，库存数字与实际服务脱节，预警可能滞后。
- **耗材无库存预警**：`supplies` 缺少 `min_stock` 字段。
- **`hours_overdue` 单位错位**：SQL 给出的是「天」，前端再 `* 24` 取整，仍能展示但语义不直观；建议直接用 `(JULIANDAY('now') - JULIANDAY(...)) * 24`。
- **客户冗余字段未同步**：客户档案修改后，历史工单中的 `customer_name/customer_phone` 不会更新（这是有意为之的快照设计，但需在产品文档中明确）。
- **日志字段缺失**：工单缺 `cancelled_by` / `cancel_reason` / `assigned_at` 等，事后难以追溯。

### 10.3 数据/性能

- **没有分页**：工单、客户、师傅列表全表返回；数据量大时前端卡顿。
- **search 用 LIKE %...%**：无前缀场景下索引不可用，需考虑 FTS5 或独立的搜索字段。
- **数据库文件位于代码目录**：`backend/locksmith.db` 与代码同目录，部署时容易被覆盖；建议放到独立 data 目录并加入备份策略。

### 10.4 工程化

- **错误处理统一性**：路由内部 catch 后大多返回通用 `创建失败 / 更新失败`，不区分约束冲突外的具体错误；可统一中间件。
- **没有自动化测试**：`backend/package.json` 的 `test` 是占位脚本。
- **缺少 Docker / 启动脚本**：根目录没有 README / docker-compose；新成员上手需要分别 `npm install` 启动。
- **`react-chartjs-2`/`tailwindcss` 等依赖未在 `frontend/package.json` 标注**：`tailwindcss` 在 devDependencies 中但 `index.css` 直接使用了大量 Tailwind 类，需要确认 PostCSS 配置已生效。
- **冲突校验存在 TOCTOU**：前端检查通过到提交之间存在窗口；当前后端 `POST /work-orders` 也会校验，但并发同一师傅同一时段下单仍可能漏；可加唯一索引或事务化检查。

### 10.5 可优化方向（建议优先级）

1. **安全加固**：JWT 密钥外置、CORS 限制、增加 RBAC、操作日志。
2. **库存闭环**：工单完成时按选用胚料/耗材自动扣库存，并在仓库管理页支持入库；耗材增加 `min_stock`。
3. **工单时长配置化**：以工单类型驱动冲突窗口、超时阈值。
4. **列表分页 + 排序**：所有 `GET` 列表统一加 `?page=&pageSize=&sort=`。
5. **审计 & 软删除**：`work_orders` 增加 `deleted_at`、`status_history`，避免物理删除。
6. **统一异常 & 校验**：引入 Joi/Zod 统一参数校验，错误码标准化。
7. **测试与 CI**：补 Jest/Supertest 覆盖核心工单流程；前端用 Vitest + Testing Library。
8. **README / 部署文档 / Docker Compose**：降低上手门槛。

---

## 十一、快速上手 Checklist

```bash
# 后端
cd backend && npm install && npm start   # http://localhost:8049
# 前端
cd frontend && npm install && npm run dev # http://localhost:8849
# 默认账号
admin / admin123
clerk / clerk123
```

API 健康检查：`GET http://localhost:8049/api/health`。
