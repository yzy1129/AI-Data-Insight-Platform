# AI 数据洞察平台 v1.0

上传数据 → 数据清洗 → 可视化分析 → 机器学习 → AI 分析报告

## 技术栈

- **前端**: React 19 + TypeScript + Vite + Ant Design 6 + ECharts + Tailwind CSS
- **后端**: FastAPI + SQLAlchemy + MySQL + Pandas + Scikit-learn
- **AI**: 豆包大模型 API
- **导出**: ReportLab (PDF) + python-docx (Word)

## 快速启动

### 前置条件

- Python 3.10+
- Node.js 18+
- MySQL 8.0+

### 1. 数据库配置

确保 MySQL 中已创建数据库:
```sql
CREATE DATABASE `ai-data-insight-platform` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

默认连接配置 (可在 `backend/.env` 中修改):
- 用户: root
- 密码: 123456
- 数据库: ai-data-insight-platform

### 2. 后端启动

```bash
cd backend
pip install -r requirements.txt
python main.py
```

后端运行在 http://localhost:8001
API 文档: http://localhost:8001/docs

### 3. 用户端前端启动

```bash
cd frontend
npm install
npm run dev
```

用户端运行在 http://localhost:3000

### 4. 管理后台前端启动

```bash
cd frontend-admin
npm install
npm run dev
```

管理后台运行在 http://localhost:3001

### 5. 一键启动 (Windows)

双击 `start.bat` 即可同时启动后端、用户端和管理后台。

## 功能模块

### 用户管理
- 用户注册、登录 (JWT 认证)
- 管理员/普通用户分级
- **密码重置** (邮箱验证 + 令牌重置)
- **修改密码**

### 数据上传与管理
- 支持 CSV / Excel 文件上传
- 自动数据校验与预处理
- 数据预览与版本管理
- **数据集版本管理** (上传新版本、查看历史版本)
- **数据对比分析** (两个数据集间的统计对比)

### 数据预处理/清洗 🆕
- **缺失值处理**: 均值/中位数/众数/前向填充/后向填充/零值/固定值/删除
- **去重**: 按指定列或全量去重
- **异常值移除**: IQR 方法 / Z-score 方法
- **列操作**: 重命名列、删除列
- **类型转换**: int/float/str/datetime/category
- **行过滤**: 支持 eq/ne/gt/gte/lt/lte/contains 等操作符

### 数据可视化分析
- 自动生成描述性统计
- 7 种图表类型: 折线图、柱状图、饼图、散点图、热力图、箱线图、直方图
- 交互式探索: 筛选、排序、缩放
- 自定义图表生成
- **图表保存与收藏** (保存自定义图表、收藏/取消收藏)

### 数据聚合与透视表 🆕
- **透视表**: 行/列/值自由组合，支持 mean/sum/count/min/max/median/std
- **分组聚合**: 多列分组 + 自定义聚合函数

### 机器学习分析 🆕
- **KMeans 聚类**: 特征选择、聚类数调整、轮廓系数评估、聚类散点图
- **DBSCAN 聚类**: 基于密度的聚类，自动识别噪声点
- **线性回归**: R²、RMSE、系数、实际 vs 预测散点图
- **随机森林回归**: 特征重要性、实际 vs 预测
- **随机森林分类**: 准确率、特征重要性、分类报告
- **PCA 主成分分析**: 方差解释率、载荷矩阵、PCA 散点图

### AI 智能分析报告
- 自动生成自然语言分析报告
- 趋势、异常和关键洞察检测
- 数据问答对话功能
- **报告导出 PDF / Word**
- 报告导出与历史管理

### 数据分享与协作 🆕
- **数据集分享链接** (生成/撤销分享令牌)
- **报告公开访问** (通过分享链接查看报告)

### 定时任务 🆕
- **定时自动分析** (按设定间隔自动生成分析报告)
- 任务管理 (创建/暂停/删除/立即执行)

### 管理员后台 🆕
- **系统概览** (用户数、数据集数、报告数、数据总量)
- **用户管理** (查看用户列表、启用/禁用/删除用户、角色管理)
- **数据集管理** (查看所有用户的数据集)
- **报告管理** (查看所有用户的分析报告)
- **审计日志** (记录用户操作：登录、注册、上传、删除等)
- **系统设置** (管理员信息、系统信息)

### 系统功能 🆕
- **深色/浅色主题切换** (侧边栏开关，持久化到 localStorage)
- **API 限流** (基于 slowapi 的请求频率限制)
- **自定义查询** (对数据集执行 pandas 表达式查询)

## 项目结构

```
AI-Data-Insight-Platform/
├── backend/
│   ├── app/
│   │   ├── api/              # API 路由
│   │   │   ├── auth.py       # 认证 (登录/注册/密码重置)
│   │   │   ├── data.py       # 数据管理 (上传/版本/对比/查询)
│   │   │   ├── analysis.py   # 数据分析 (统计/图表)
│   │   │   ├── ai.py         # AI 报告与对话
│   │   │   ├── cleaning.py   # 数据清洗
│   │   │   ├── ml.py         # 机器学习
│   │   │   ├── export.py     # 导出 (PDF/Word/CSV/Excel)
│   │   │   ├── charts.py     # 图表收藏管理
│   │   │   ├── sharing.py    # 分享功能
│   │   │   ├── pivot.py      # 透视表与聚合
│   │   │   ├── admin.py      # 管理后台 API
│   │   │   └── schedule.py   # 定时任务
│   │   ├── models/           # 数据库模型
│   │   ├── schemas/          # Pydantic 模型
│   │   ├── services/         # 业务逻辑
│   │   ├── utils/            # 工具函数
│   │   ├── config.py         # 配置
│   │   ├── database.py       # 数据库连接
│   │   └── main.py           # 应用入口
│   ├── uploads/              # 上传文件目录
│   ├── requirements.txt
│   └── .env
├── frontend/                 # 用户端前端 (端口 3000)
│   ├── src/
│   │   ├── api/              # API 调用
│   │   ├── components/       # 组件
│   │   ├── pages/            # 页面 (数据上传/分析/报告等)
│   │   ├── stores/           # 状态管理 (Zustand)
│   │   ├── types/            # 类型定义
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── frontend-admin/           # 管理后台前端 (端口 3001) 🆕
│   ├── src/
│   │   ├── api/              # API 调用
│   │   ├── components/       # 组件 (AdminLayout)
│   │   ├── pages/            # 页面 (概览/用户/数据集/日志等)
│   │   ├── stores/           # 状态管理 (Zustand)
│   │   ├── types/            # 类型定义
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── start.bat
└── README.md
```

## AI 服务配置

编辑 `backend/.env` 配置豆包大模型 API:

```
DOUBAO_API_KEY=your-api-key
DOUBAO_API_URL=https://ark.cn-beijing.volces.com/api/v3/chat/completions
DOUBAO_MODEL=doubao-1.5-pro-32k-250115
```

如未配置 AI 服务，系统将使用内置的降级报告生成。

## API 端点总览

| 模块 | 端点数 | 说明 |
|------|--------|------|
| 认证 | 7 | 注册/登录/用户信息/密码重置/修改密码 |
| 数据管理 | 9 | 上传/列表/预览/删除/版本/对比/查询 |
| 数据分析 | 4 | 统计/图表/自动图表/列信息 |
| AI 分析 | 5 | 报告CRUD/数据问答 |
| 数据清洗 | 8 | 缺失值/去重/异常值/列操作/类型转换/行过滤 |
| 机器学习 | 5 | 聚类/回归/分类/PCA/列信息 |
| 导出 | 2 | 报告导出/数据导出 |
| 图表管理 | 4 | 保存/列表/收藏/删除 |
| 分享 | 4 | 数据集分享/报告分享 |
| 透视分析 | 2 | 透视表/聚合 |
| 管理后台 | 8 | 概览/用户管理/数据集管理/报告管理/审计日志/系统信息 |
| 定时任务 | 5 | 创建/列表/切换/删除/立即执行 |
| **合计** | **59** | |
