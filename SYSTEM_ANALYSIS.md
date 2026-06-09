# 锁匠工单管理系统 - 系统架构与业务流程分析文档

## 目录

1. [系统概述](#1-系统概述)
2. [技术栈选型](#2-技术栈选型)
3. [目录结构说明](#3-目录结构说明)
4. [后端架构设计](#4-后端架构设计)
5. [前端架构设计](#5-前端架构设计)
6. [数据库表设计](#6-数据库表设计)
7. [核心业务流程](#7-核心业务流程)
8. [关键功能模块详解](#8-关键功能模块详解)
9. [前后端接口对应关系](#9-前后端接口对应关系)
10. [风险点分析](#10-风险点分析)
11. [可优化方向建议](#11-可优化方向建议)

---

## 1. 系统概述

锁匠工单管理系统是一个面向锁匠服务行业的业务管理平台，主要功能包括：
- 工单全生命周期管理（创建→派单→服务→收款→完成）
- 客户信息管理
- 师傅排班与负载管理
- 钥匙胚料、锁芯品牌、工具耗材的库存管理
- 数据统计与可视化看板
- 用户登录与权限控制

### 默认测试账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 管理员 | admin | admin123 |
| 店员 | clerk | clerk123 |

---

## 2. 技术栈选型

### 后端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | - | 运行时环境 |
| Express | 5.2.1 | Web 框架 |
| better-sqlite3 | 12.10.0 | SQLite 数据库驱动（同步API，高性能） |
| jsonwebtoken | 9.0.3 | JWT 认证令牌 |
| bcryptjs | 3.0.3 | 密码加密 |
| cors | 2.8.6 | 跨域资源共享 |
| morgan | 1.10.1 | HTTP 请求日志 |

### 前端技术栈
| 技术 | 版本 | 用途 |
|------|------|------|
| React | 18.2.0 | UI 框架 |
| React Router DOM | 6.20.0 | 前端路由 |
| Axios | 1.6.2 | HTTP 客户端 |
| Chart.js + react-chartjs-2 | 4.4.0 / 5.2.0 | 数据可视化图表 |
| Vite | 5.0.0 | 构建工具 |
| Tailwind CSS | 3.3.5 | 原子化 CSS 框架 |

### 服务端口
- **后端服务**: http://localhost:8049
- **前端开发服务器**: http://localhost:8849（通过 Vite 代理转发 `/api` 请求到后端）

---

## 3. 目录结构说明

```
locksmith-workorder-system/
├── backend/                          # 后端服务目录
│   ├── index.js                      # 服务入口，Express 配置与路由挂载
│   ├── database.js                   # 数据库初始化与表结构定义
│   ├── package.json                  # 后端依赖配置
│   ├── middleware/
│   │   └── auth.js                   # JWT 认证中间件
│   ├── routes/                       # API 路由层（按业务模块划分）
│   │   ├── auth.js                   # 认证相关接口（登录、获取用户信息）
│   │   ├── workOrders.js             # 工单管理接口（核心业务）
│   │   ├── customers.js              # 客户管理接口
│   │   ├── masters.js                # 师傅管理接口
│   │   ├── keyBlanks.js              # 钥匙胚料库存接口
│   │   ├── lockBrands.js             # 锁芯品牌接口
│   │   ├── supplies.js               # 工具耗材接口
│   │   └── dashboard.js              # 统计看板数据接口
│   └── utils/
│       └── validators.js             # 后端数据校验工具（手机号校验）
│
└── frontend/                         # 前端应用目录
    ├── index.html                    # HTML 入口
    ├── vite.config.js                # Vite 配置（端口、代理）
    ├── package.json                  # 前端依赖配置
    ├── tailwind.config.js            # Tailwind CSS 配置
    └── src/
        ├── main.jsx                  # React 应用入口
        ├── App.jsx                   # 路由配置与根组件
        ├── index.css                 # 全局样式
        ├── context/
        │   └── AuthContext.jsx       # 认证状态管理 Context
        ├── components/               # 可复用组件
        │   ├── Layout.jsx            # 主布局（侧边栏+顶部导航）
        │   ├── ProtectedRoute.jsx    # 路由守卫（登录验证）
        │   ├── Modal.jsx             # 通用弹窗组件
        │   ├── ConfirmModal.jsx      # 确认弹窗组件
        │   └── Toast.jsx             # 消息提示组件
        ├── pages/                    # 页面组件
        │   ├── Login.jsx             # 登录页
        │   ├── Dashboard.jsx         # 统计看板页
        │   ├── WorkOrders.jsx        # 工单管理页（核心页面）
        │   ├── Customers.jsx         # 客户管理页
        │   ├── Masters.jsx           # 师傅管理页
        │   ├── KeyBlanks.jsx         # 钥匙胚料页
        │   ├── LockBrands.jsx        # 锁芯品牌页
        │   └── Supplies.jsx          # 工具耗材页
        └── utils/
            ├── api.js                # Axios 封装与 API 模块定义
            ├── helpers.js            # 前端工具函数（状态映射、格式化）
            └── validators.js         # 前端数据校验工具（手机号校验）
```

---

## 4. 后端架构设计

### 4.1 整体架构

后端采用经典的 **Express 分层架构**，结构清晰简单：

```
HTTP 请求 → CORS → Morgan日志 → JSON解析 → 路由匹配 → [认证中间件] → 业务处理 → 数据库操作 → JSON响应
```

### 4.2 中间件说明

| 中间件 | 位置 | 作用 |
|--------|------|------|
| cors | [index.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/index.js#L17) | 允许跨域请求 |
| morgan('dev') | [index.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/index.js#L18) | 开发环境请求日志输出 |
| express.json() | [index.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/index.js#L19) | 解析 JSON 请求体 |
| authenticateToken | [middleware/auth.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/middleware/auth.js#L5-L20) | JWT 令牌验证（除 `/api/auth` 外所有接口均需认证） |

### 4.3 认证机制

认证采用 **JWT (JSON Web Token)** 方案：

1. **登录流程** ([routes/auth.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/auth.js#L9-L43))：
   - 接收用户名密码 → 查询数据库 → bcrypt 比对密码
   - 验证成功后签发 JWT，有效期 24 小时
   - 返回 token 和用户基本信息（id、username、name、role）

2. **令牌验证** ([middleware/auth.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/middleware/auth.js#L5-L20))：
   - 从 Authorization 请求头提取 Bearer token
   - 使用密钥 `locksmith-secret-key-2024` 验证签名
   - 验证通过后将用户信息挂载到 `req.user`，继续后续处理

3. **安全提示**：当前 JWT_SECRET 硬编码在代码中，存在安全隐患（详见风险点章节）。

---

## 5. 前端架构设计

### 5.1 整体架构

前端采用 **React + Context API** 的状态管理方案，组件分层清晰：

```
main.jsx
  └── BrowserRouter
       └── ToastProvider (全局消息提示)
            └── AuthProvider (认证状态管理)
                 └── App.jsx (路由配置)
                      ├── /login → Login 页面（无需认证）
                      └── 其他路由 → ProtectedRoute → Layout → 业务页面
```

### 5.2 核心组件职责

| 组件 | 文件 | 职责 |
|------|------|------|
| AuthProvider | [context/AuthContext.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/context/AuthContext.jsx) | 管理用户登录状态、token 持久化（localStorage）、自动获取用户信息、登出功能 |
| ProtectedRoute | [components/ProtectedRoute.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/ProtectedRoute.jsx) | 路由守卫，未登录用户自动跳转至登录页 |
| Layout | [components/Layout.jsx](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/components/Layout.jsx) | 主框架布局，包含顶部导航栏、侧边栏菜单、用户信息展示、退出按钮 |
| api | [utils/api.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/api.js) | Axios 实例封装，自动添加 token、统一处理 401 跳转 |

### 5.3 API 封装设计

[utils/api.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/api.js) 采用模块化设计，按业务模块导出 API 对象：

- **请求拦截器**：自动从 localStorage 读取 token，添加到 Authorization 请求头
- **响应拦截器**：遇到 401 状态码时自动清除本地存储并跳转登录页
- **模块化组织**：authAPI、workOrdersAPI、customersAPI、mastersAPI、keyBlanksAPI、lockBrandsAPI、suppliesAPI、dashboardAPI

### 5.4 状态管理方案

项目未使用 Redux 等状态管理库，采用以下轻量方案：
- **全局状态**：通过 React Context（AuthContext）管理登录用户信息
- **页面状态**：各页面内部使用 useState 管理表单、列表、弹窗等局部状态
- **数据缓存**：无前端缓存，每次进入页面重新请求后端数据
- **数据持久化**：token 和用户信息存储在 localStorage

---

## 6. 数据库表设计

数据库采用 SQLite，通过 better-sqlite3 驱动操作。所有表在 [database.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/database.js) 初始化时自动创建。

### 6.1 数据表清单与关系

```
┌─────────────────┐         ┌─────────────────┐
│     users       │         │   lock_brands   │
│  (系统用户)      │         │  (锁芯品牌)      │
└────────┬────────┘         └────────┬────────┘
         │                           │
         │ created_by                │
         ▼                           │
┌─────────────────┐         ┌────────┴────────┐
│   work_orders   │◄────────┤                 │
│   (工单表-核心)  │         │                 │
└───────┬───┬─────┘         └─────────────────┘
        │   │
        │   │ master_id        ┌─────────────────┐
        │   └─────────────────►│    masters      │
        │                      │  (师傅信息)      │
        │ customer_id          └─────────────────┘
        ▼
┌─────────────────┐         ┌─────────────────┐
│   customers     │         │   key_blanks    │
│  (客户信息)      │         │  (钥匙胚料库存)  │
└─────────────────┘         └────────┬────────┘
                                     │
                                     │ key_blank_id
                                     │
                            ┌────────┴────────┐
                            │  work_orders    │
                            └─────────────────┘

┌─────────────────┐
│    supplies     │
│  (工具耗材库存)  │
└─────────────────┘
```

### 6.2 各表字段详解

#### users - 系统用户表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 用户ID |
| username | TEXT UNIQUE | 登录用户名 |
| password | TEXT | bcrypt 加密后的密码 |
| name | TEXT | 用户姓名 |
| role | TEXT | 角色（admin/clerk），当前未做细粒度权限控制 |
| created_at | DATETIME | 创建时间 |

#### key_blanks - 钥匙胚料表（含库存预警）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 胚料ID |
| model | TEXT UNIQUE | 型号 |
| name | TEXT | 名称 |
| brand | TEXT | 适用品牌 |
| price | REAL | 单价 |
| stock | INTEGER | 当前库存 |
| min_stock | INTEGER | 最低库存阈值（默认5），用于库存预警 |
| description | TEXT | 描述 |
| created_at/updated_at | DATETIME | 时间戳 |

#### lock_brands - 锁芯品牌表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 品牌ID |
| name | TEXT UNIQUE | 品牌名称 |
| description | TEXT | 品牌描述 |
| created_at | DATETIME | 创建时间 |

#### supplies - 工具耗材表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 耗材ID |
| name | TEXT UNIQUE | 名称 |
| category | TEXT | 分类（工具/耗材等） |
| price | REAL | 单价 |
| stock | INTEGER | 库存数量 |
| unit | TEXT | 单位（个/瓶/张/套等） |
| created_at/updated_at | DATETIME | 时间戳 |

#### customers - 客户信息表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 客户ID |
| name | TEXT | 客户姓名 |
| phone | TEXT UNIQUE | 手机号（唯一约束） |
| address | TEXT | 地址 |
| id_card | TEXT | 身份证号（锁匠行业安全核验需要） |
| notes | TEXT | 备注 |
| created_at | DATETIME | 创建时间 |

#### masters - 师傅信息表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 师傅ID |
| name | TEXT | 姓名 |
| phone | TEXT UNIQUE | 手机号 |
| status | TEXT | 状态（active/inactive），inactive 的师傅不会出现在派单选项中 |
| skills | TEXT | 技能描述（逗号分隔：配钥匙,换锁芯,上门开锁等） |
| created_at | DATETIME | 创建时间 |

#### work_orders - 工单表（核心表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 工单ID |
| order_no | TEXT UNIQUE | 工单编号（WO + 日期 + 4位序号，如 WO2406090001） |
| type | TEXT | 工单类型：key_copy(配钥匙) / lock_change(换锁芯) / door_unlock(上门开锁) / card_registration(门禁卡登记) |
| status | TEXT | 工单状态：pending(待确认) / assigned(已派单) / in_progress(服务中) / pending_payment(待收款) / completed(已完成) / cancelled(已取消) |
| customer_id | INTEGER FK | 关联客户ID（可选） |
| customer_name | TEXT | 客户姓名（冗余存储，支持不建客户档案直接下单） |
| customer_phone | TEXT | 客户电话（冗余存储） |
| service_address | TEXT | 服务地址（必填） |
| appointment_time | DATETIME | 预约时间（必填） |
| master_id | INTEGER FK | 指派师傅ID（可选） |
| lock_brand_id | INTEGER FK | 锁芯品牌ID（可选） |
| key_blank_id | INTEGER FK | 钥匙胚料ID（可选） |
| materials | TEXT | 用料说明 |
| labor_fee | REAL | 人工费 |
| material_fee | REAL | 材料费 |
| total_fee | REAL | 总费用 |
| security_notes | TEXT | 安全核验备注（记录房产证、身份核验等信息） |
| service_notes | TEXT | 服务备注 |
| start_time | DATETIME | 服务开始时间（进入 in_progress 状态时自动记录） |
| end_time | DATETIME | 服务结束时间（进入 completed/cancelled 状态时自动记录） |
| created_by | INTEGER FK | 创建人（关联 users.id） |
| created_at/updated_at | DATETIME | 时间戳 |

**索引设计**：
- `idx_work_orders_master`：master_id 字段索引（加速师傅工单查询）
- `idx_work_orders_status`：status 字段索引（加速状态筛选）
- `idx_work_orders_appointment`：appointment_time 字段索引（加速时间范围查询、冲突检测）

---

## 7. 核心业务流程

### 7.1 工单状态流转图

```
                          ┌─────────────┐
                          │   pending   │
                          │   待确认     │
                          └──────┬──────┘
                                 │
                    ┌────────────┴────────────┐
                    │ 指派师傅（编辑工单）      │
                    │ 或直接标记为已派单        │
                    └────────────┬────────────┘
                                 ▼
                          ┌─────────────┐
                          │  assigned   │
                          │  已派单      │
                          └──────┬──────┘
                                 │
                    ┌────────────┴────────────┐
                    │ 师傅开始服务              │
                    └────────────┬────────────┘
                                 ▼
                          ┌─────────────┐
                    ┌────►│ in_progress │◄───┐
                    │     │   服务中     │    │
                    │     └──────┬──────┘    │
                    │            │           │
                    │  ┌─────────┴────────┐  │
                    │  │ 服务完成，待收款  │  │
                    │  └─────────┬────────┘  │
                    │            ▼           │
                    │     ┌─────────────┐    │
                    │     │pending_pay- │    │
                    │     │  ment 待收款│    │
                    │     └──────┬──────┘    │
                    │            │           │
                    │  ┌─────────┴────────┐  │
                    │  │ 收款完成          │  │
                    │  └─────────┬────────┘  │
                    │            ▼           │
                    │     ┌─────────────┐    │
                    └─────┤ completed   │────┘
                          │  已完成      │
                          └─────────────┘

       ┌──────────────────────────────────────────────┐
       │ 任意非终态均可取消                              │
       └──────────────────┬───────────────────────────┘
                          ▼
                   ┌─────────────┐
                   │ cancelled   │
                   │  已取消      │
                   └─────────────┘
```

### 7.2 工单创建完整流程

```
前端 WorkOrders.jsx                         后端 workOrders.js
───────────────────                         ─────────────────
1. 用户点击「新增工单」
2. 打开新增工单 Modal
3. 填写表单（类型、客户、地址、时间等）
   ├─ 选择已有客户：自动填充姓名、电话、地址
   └─ 新客户：手动输入信息

4. [实时校验] 手机号输入时：
   └─ 调用 validatePhoneWithMessage
      └─ 正则 /^1[3-9]\d{9}$/ 校验

5. [实时校验] 选择师傅+预约时间时：
   └─ useEffect 监听变化
      └─ 调用 workOrdersAPI.checkConflict()
         └─ POST /api/work-orders/check-conflict
            └─ checkMasterConflict()
               ├─ 查询该师傅在预约时间±30分钟内
               │  是否有未完成工单
               └─ 返回 hasConflict: true/false
            └─ 返回结果
         └─ 若冲突：显示红色警告，禁用提交按钮

6. 用户点击「保存」
7. 再次校验手机号、冲突检测（双重验证）
8. POST /api/work-orders
   └─ 后端验证：
      ├─ 必填字段校验（type/service_address/appointment_time）
      ├─ 手机号格式校验
      ├─ 师傅时间冲突校验（服务端再校验一次）
      └─ generateOrderNo() 生成工单编号
         └─ 格式：WO + YYMMDD + 4位序号
9. INSERT INTO work_orders，状态默认为 'pending'
10. 返回新工单数据
    └─ 前端刷新列表、显示成功提示、关闭弹窗
```

### 7.3 工单查询与筛选流程

**筛选条件**（可组合）：
- 状态筛选：按工单状态（待确认/已派单/服务中/待收款/已完成/已取消）
- 类型筛选：按工单类型（配钥匙/换锁芯/上门开锁/门禁卡登记）
- 关键词搜索：匹配工单号、客户姓名、客户电话（模糊查询 LIKE %keyword%）
- 后端还支持日期范围筛选（date_from/date_to），但前端当前未暴露该UI
- 后端还支持按师傅筛选（master_id），前端当前未暴露该UI

**数据加载**：
- 使用 useEffect 监听 filters 变化，自动重新查询
- 使用 Promise.all 并行加载工单列表、师傅列表、客户列表、胚料列表、品牌列表
- 查询结果 LEFT JOIN 关联表，返回 master_name、key_blank_name、lock_brand_name 避免二次查询

### 7.4 指派师傅流程

1. 在工单列表点击「编辑」
2. 在表单中选择师傅（下拉列表只显示 status=active 的师傅）
3. 前端实时检测时间冲突，如有冲突提示并阻止提交
4. 后端更新时再次检测冲突（防止并发问题）
5. 保存成功后：
   - 工单 master_id 更新为所选师傅
   - 工单状态仍为 pending（需手动点击推进到 assigned）
   - 或者用户可以直接在列表点击「已派单」按钮（系统校验必须已指派师傅）

**冲突检测算法**（[workOrders.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/routes/workOrders.js#L32-L61)）：
- 预约时间前后各 30 分钟为缓冲期
- 只排除状态为 completed、cancelled 的工单（进行中的工单算占用）
- 编辑时 excludeOrderId 排除当前工单本身

### 7.5 工单状态流转操作

前端提供「下一步」快捷按钮，根据当前状态自动推荐下一状态：

| 当前状态 | 显示按钮 | 点击后状态 | 前置条件 |
|----------|----------|------------|----------|
| pending | 已派单 | assigned | 必须已指派师傅 |
| assigned | 服务中 | in_progress | - |
| in_progress | 待收款 | pending_payment | - |
| pending_payment | 已完成 | completed | - |
| 任意非终态 | 取消 | cancelled | - |

**状态变更触发的自动记录**：
- 进入 `in_progress` 时：自动记录 `start_time = 当前时间`
- 进入 `completed` 或 `cancelled` 时：自动记录 `end_time = 当前时间`

### 7.6 工单完成/取消流程

- **完成流程**：pending → assigned → in_progress → pending_payment → completed
  - 服务完成后标记待收款，收到款项后标记完成
  - completed 为终态，不可再变更状态（前端UI不显示操作按钮）
- **取消流程**：任意非终态均可取消
  - 取消时记录 end_time
  - 取消后该师傅的时间段释放，可安排其他工单
  - 已取消工单默认仍在列表中显示（可通过状态筛选过滤）

---

## 8. 关键功能模块详解

### 8.1 手机号校验

前后端均实现了手机号校验，双重验证：

**校验规则**（正则 `/^1[3-9]\d{9}$/`）：
- 必须以 1 开头
- 第二位为 3-9
- 总共 11 位数字

**前端校验**：
- [utils/validators.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/frontend/src/utils/validators.js)：提供 `validatePhone` 和 `validatePhoneWithMessage`
- 表单输入时实时校验，显示错误提示，错误时禁用提交按钮

**后端校验**：
- [utils/validators.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/utils/validators.js)：同样的正则
- 所有涉及手机号的接口（客户创建/更新、工单创建/更新、师傅创建/更新）均调用服务端校验
- 即使前端绕过校验，后端也会拦截

### 8.2 预约时间冲突校验

详见 7.4 节。特点：
- 30 分钟缓冲窗口（可根据业务调整）
- 排除已完成和已取消的工单
- 前端实时校验 + 后端最终校验双重保障
- 提供独立的 `/api/work-orders/check-conflict` 接口用于预校验

### 8.3 库存预警

库存预警只针对 **钥匙胚料 key_blanks**（supplies 表虽然也有 stock 字段但未实现预警）：

- **预警规则**：当 `stock <= min_stock` 时触发预警
- **数据来源**：`GET /api/dashboard/stats` 返回 `lowStockBlanks` 数组
- **前端展示**：
  - 仪表盘顶部统计卡片显示预警数量
  - 仪表盘「库存预警」卡片列出所有预警项，显示当前库存/最低库存
  - 钥匙胚料列表页支持 `?lowStock=true` 参数筛选低库存项（但前端UI未提供该筛选按钮）

### 8.4 统计看板（Dashboard）

接口：`GET /api/dashboard/stats`，返回以下统计数据：

| 数据项 | 说明 | SQL 实现要点 |
|--------|------|-------------|
| lowStockBlanks | 低库存钥匙胚料列表 | WHERE stock <= min_stock |
| orderTypeStats | 工单类型分布（饼图） | GROUP BY type，用于饼图展示 |
| masterLoad | 师傅负载情况 | LEFT JOIN work_orders，统计待处理工单数、今日工单数，用于负载进度条 |
| timeoutOrders | 超时服务工单列表 | 预约时间早于当前时间1小时以上且未完成/取消的工单，计算超时小时数 |
| todayStats | 今日统计 | 今日创建工单数、今日完成数、今日营收（已完成工单 total_fee 之和） |
| statusStats | 工单状态分布 | GROUP BY status（当前前端饼图只展示了类型分布，未展示状态分布） |

**图表组件**：使用 Chart.js 的 Pie 组件展示工单类型占比。

### 8.5 客户管理

- 支持 CRUD 操作，手机号唯一约束
- 创建工单时可选择已有客户，自动填充信息，避免重复录入
- 支持按姓名/电话搜索
- 客户表中有 id_card 字段用于锁匠行业的安全身份核验

### 8.6 师傅管理

- 支持 CRUD 操作，手机号唯一约束
- 师傅有 active/inactive 状态，inactive 师傅不会出现在派单下拉列表中
- 删除师傅时校验：如果该师傅有关联工单，禁止删除并提示先处理工单
- 提供 `/api/masters/:id/schedule` 接口查询师傅排班（按日期筛选），但前端当前未使用该接口做排班视图

---

## 9. 前后端接口对应关系

### 9.1 接口总览

| 前端模块 | 前端页面 | API 前缀 | 后端路由文件 |
|----------|----------|----------|-------------|
| 认证 | Login.jsx | /api/auth | routes/auth.js |
| 工单 | WorkOrders.jsx | /api/work-orders | routes/workOrders.js |
| 客户 | Customers.jsx | /api/customers | routes/customers.js |
| 师傅 | Masters.jsx | /api/masters | routes/masters.js |
| 钥匙胚料 | KeyBlanks.jsx | /api/key-blanks | routes/keyBlanks.js |
| 锁芯品牌 | LockBrands.jsx | /api/lock-brands | routes/lockBrands.js |
| 工具耗材 | Supplies.jsx | /api/supplies | routes/supplies.js |
| 统计 | Dashboard.jsx | /api/dashboard | routes/dashboard.js |

### 9.2 工单模块接口详情

| 前端方法 | HTTP 方法 | 接口路径 | 功能 |
|----------|-----------|----------|------|
| workOrdersAPI.getAll | GET | /api/work-orders | 查询工单列表（支持 status/type/master_id/date_from/date_to/search 筛选） |
| workOrdersAPI.get | GET | /api/work-orders/:id | 获取单个工单详情 |
| workOrdersAPI.create | POST | /api/work-orders | 创建工单（自动生成工单号，初始状态 pending） |
| workOrdersAPI.update | PUT | /api/work-orders/:id | 更新工单信息（含手机号校验、冲突校验） |
| workOrdersAPI.updateStatus | PATCH | /api/work-orders/:id/status | 更新工单状态（自动记录 start_time/end_time） |
| workOrdersAPI.delete | DELETE | /api/work-orders/:id | 删除工单（物理删除） |
| workOrdersAPI.checkConflict | POST | /api/work-orders/check-conflict | 预检查师傅时间冲突 |

### 9.3 其他模块接口模式

所有基础数据模块（客户、师傅、胚料、品牌、耗材）均遵循标准 RESTful 风格：

- `GET /api/xxx` - 查询列表（支持搜索/筛选参数）
- `GET /api/xxx/:id` - 获取单条记录
- `POST /api/xxx` - 新建记录
- `PUT /api/xxx/:id` - 更新记录
- `DELETE /api/xxx/:id` - 删除记录

特殊接口：
- `GET /api/masters/:id/schedule?date=YYYY-MM-DD` - 师傅排班查询
- `GET /api/key-blanks?lowStock=true` - 筛选低库存胚料
- `GET /api/supplies/categories` - 获取耗材分类列表

---

## 10. 风险点分析

### 10.1 安全风险

| 风险点 | 位置 | 严重程度 | 说明 |
|--------|------|----------|------|
| JWT 密钥硬编码 | [middleware/auth.js](file:///Users/zhangxinyu/sunxidan/9999-gsb/0608/locksmith-workorder-system/backend/middleware/auth.js#L3) | 高 | `locksmith-secret-key-2024` 直接写在代码中，若代码泄露可伪造任意token |
| 无角色权限控制 | 所有路由 | 中 | users 表有 role 字段（admin/clerk）但未使用，所有登录用户权限相同，店员也能删除师傅、删除工单 |
| SQL注入风险 | 各路由文件 | 低 | 使用 better-sqlite3 的参数化查询（prepare + ? 占位符），已有效防止SQL注入 |
| 密码强度无要求 | auth.js | 低 | 默认密码 admin123/clerk123 过于简单，无密码复杂度校验 |
| HTTPS 未配置 | 部署层面 | 中 | 生产环境若用HTTP，token 可能被网络嗅探 |
| 无操作日志 | 所有写操作 | 中 | 工单创建、修改、状态变更、删除等操作无审计日志，出问题无法追溯 |
| CORS 全开 | index.js | 低 | `app.use(cors())` 允许所有来源，生产环境应限制 |

### 10.2 数据一致性风险

| 风险点 | 位置 | 严重程度 | 说明 |
|--------|------|----------|------|
| 工单删除为物理删除 | workOrders.js DELETE | 中 | 工单直接 DELETE，无软删除机制，误删无法恢复，历史数据丢失 |
| 客户/师傅/胚料可被删除影响关联数据 | 各路由 | 中 | 删除客户时，历史工单的 customer_id 成为孤儿数据（虽有外键但代码未限制） |
| 库存无出库记录 | 工单完成流程 | 中 | 工单中使用了 key_blank_id 但完成工单时不扣减库存，也无库存流水记录，库存数据不准确 |
| 时间冲突检测存在竞态条件 | workOrders.js | 低 | 前端校验通过后到后端保存前，若其他人同时操作仍可能冲突（当前后端已做二次校验，实际风险较低） |
| 总费用可手动输入 | WorkOrders.jsx | 中 | total_fee 不是自动计算 labor_fee + material_fee，而是手动输入，可能漏填或填错 |
| 无数据库事务 | 涉及多表操作时 | 低 | 当前无跨表写入操作，但如果后续添加入库/出库流水则需要事务 |

### 10.3 业务逻辑风险

| 风险点 | 位置 | 严重程度 | 说明 |
|--------|------|----------|------|
| 工单状态可任意跳转 | workOrders.js PATCH /status | 中 | 后端只校验状态值是否在枚举中，不校验状态流转合法性（比如可直接从 pending 跳到 completed，跳过派单/服务/收款环节） |
| 取消工单无原因记录 | workOrders.js | 低 | cancelled 状态无取消原因字段，无法统计取消原因 |
| 超时判断硬编码1小时 | dashboard.js | 低 | 超过预约时间1小时算超时，硬编码无法配置 |
| 冲突检测窗口固定30分钟 | workOrders.js checkMasterConflict | 低 | 所有服务类型都是±30分钟缓冲，实际上门开锁和配钥匙所需时间差异很大 |
| supplies 库存无预警 | supplies.js / dashboard.js | 低 | key_blanks 有预警但 supplies 没有，逻辑不一致 |

### 10.4 技术债务与可维护性风险

| 风险点 | 位置 | 说明 |
|--------|------|------|
| 后端无输入验证库 | 各路由 | 手写校验逻辑，容易遗漏，复杂校验时代码臃肿 |
| 无分层架构 | 后端 | 路由文件直接写 SQL，没有 service/service 层，业务逻辑与路由耦合，单元测试困难 |
| 无统一错误处理 | index.js | 只有一个兜底 500 错误处理，没有业务错误码体系 |
| 无配置文件 | 所有硬编码 | 端口、JWT密钥、数据库路径、超时阈值等全部硬编码，多环境部署困难 |
| 无数据库迁移机制 | database.js | 表结构修改只能手动改代码删库重建，生产环境升级困难 |
| 无日志系统 | 后端 | 只有 morgan 访问日志，无业务日志、错误日志分级 |
| 无测试代码 | 整个项目 | 没有单元测试、集成测试 |
| 手机号校验前后端重复 | validators.js | 同一份正则前后端各写了一遍，维护时可能不同步 |

---

## 11. 可优化方向建议

### 11.1 高优先级优化（建议近期实施）

1. **环境变量与配置管理**
   - 使用 dotenv 将 JWT_SECRET、数据库路径、端口等配置移到 .env 文件
   - 区分 development/production/test 环境

2. **权限控制完善**
   - 基于 role 字段实现 RBAC：admin 可全部操作，clerk 不能删除基础数据、不能删除已完成工单
   - 或者至少在后端路由中加入角色校验中间件

3. **工单软删除**
   - 给 work_orders 表添加 `deleted_at` 字段
   - DELETE 接口改为软删除（设置 deleted_at），查询时默认过滤
   - 保留回收站功能或管理员可恢复

4. **工单状态流转校验**
   - 后端定义合法的状态转换矩阵，禁止跳步
   - 例如：只能 pending → assigned → in_progress → pending_payment → completed，或任意状态 → cancelled
   - 前端按钮可保留灵活性但后端必须做最终校验

5. **操作审计日志**
   - 新增 audit_logs 表记录：谁、在什么时间、对哪个工单、做了什么操作、修改前后的值
   - 特别是工单状态变更、删除、金额修改等关键操作

6. **安全加固**
   - JWT 密钥从环境变量读取，使用强随机密钥
   - 添加请求频率限制（rate-limit）防止暴力破解
   - 生产环境配置 CORS 白名单
   - 添加 helmet 中间件设置安全相关 HTTP 头

### 11.2 中优先级优化

1. **库存管理完善**
   - 工单完成时自动扣减对应 key_blank 的库存
   - 添加入库/出库流水表（inventory_transactions），记录库存变动历史
   - supplies 也加入库存预警功能
   - 库存为0时创建工单给出警告

2. **费用自动计算**
   - 前端监听 labor_fee 和 material_fee 变化，自动计算 total_fee = labor_fee + material_fee
   - 后端保存时也做一次校验，防止前端提交错误数据
   - 如果选择了 key_blank_id，可自动填充 material_fee（可选）

3. **预约时间功能增强**
   - 冲突时间窗口按工单类型配置（上门开锁可能需要1小时缓冲，配钥匙15分钟足够）
   - 前端实现师傅排班日历视图，可视化查看师傅预约情况
   - 按师傅/日期查询排班接口已有后端支持，前端补充UI

4. **数据校验增强**
   - 后端引入 joi/zod 等验证库统一校验参数
   - 添加身份证号格式校验
   - 预约时间不能早于当前时间校验
   - 费用不能为负数校验

5. **后端架构分层**
   - 将 SQL 操作从 routes 抽到 service 层
   - 路由层只负责参数校验、调用service、返回响应
   - 便于单元测试和逻辑复用

6. **筛选功能完善**
   - 前端暴露日期范围筛选、师傅筛选
   - 添加分页功能（当前工单多了之后前端表格会卡顿）
   - 添加排序功能

### 11.3 低优先级优化（长期迭代）

1. **数据库升级考虑**
   - 当前 SQLite 适合单机小流量场景，如需多门店/多终端并发考虑迁移到 PostgreSQL/MySQL
   - 或者保持 SQLite 但做好定期备份

2. **消息通知功能**
   - 工单创建/派单后短信通知客户和师傅
   - 超时工单自动提醒（系统消息或短信）
   - 库存预警通知负责人补货

3. **报表导出**
   - 工单列表导出 Excel
   - 营收统计日报/周报/月报导出
   - 师傅绩效统计报表

4. **前端体验优化**
   - 添加 Loading 骨架屏
   - 列表数据缓存（react-query/swr）
   - 表单草稿保存
   - 操作快捷键
   - 深色模式

5. **测试与工程化**
   - 添加 ESLint/Prettier 后端代码规范检查
   - 后端接口单元测试（Jest + supertest）
   - 前端组件测试
   - CI/CD 流水线
   - Docker 容器化部署

6. **功能扩展**
   - 支持上传服务现场照片
   - 收款记录（支持部分支付、多种支付方式）
   - 客户回访记录
   - 员工业绩提成计算
   - 多门店/多角色支持（师傅端App/小程序）

---

## 附录：状态枚举与数据字典

### 工单状态枚举

| 值 | 中文标签 | CSS类名 | 说明 |
|----|----------|---------|------|
| pending | 待确认 | status-pending | 新建工单初始状态 |
| assigned | 已派单 | status-assigned | 已指派师傅待上门 |
| in_progress | 服务中 | status-in_progress | 师傅正在服务 |
| pending_payment | 待收款 | status-pending_payment | 服务完成待收费 |
| completed | 已完成 | status-completed | 终态：工单完结 |
| cancelled | 已取消 | status-cancelled | 终态：工单取消 |

### 工单类型枚举

| 值 | 中文标签 | CSS类名 |
|----|----------|---------|
| key_copy | 配钥匙 | type-key_copy |
| lock_change | 换锁芯 | type-lock_change |
| door_unlock | 上门开锁 | type-door_unlock |
| card_registration | 门禁卡登记 | type-card_registration |

### 师傅状态枚举

| 值 | 说明 |
|----|------|
| active | 在职（可派单） |
| inactive | 离职/休假（不可派单） |

---

*文档生成日期：2026-06-09*
