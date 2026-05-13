# 贡献指南

感谢你对 AI 数据洞察平台的兴趣！

## 如何贡献

### 报告 Bug
1. 使用 GitHub Issues 报告问题
2. 包含复现步骤、期望行为、实际行为
3. 附上截图或错误日志

### 提交功能建议
1. 在 Issues 中描述你的想法
2. 说明使用场景和预期收益

### 提交代码
1. Fork 本仓库
2. 创建功能分支: `git checkout -b feature/amazing-feature`
3. 提交更改: `git commit -m 'Add amazing feature'`
4. 推送分支: `git push origin feature/amazing-feature`
5. 创建 Pull Request

## 开发规范

### 后端 (Python)
- 遵循 PEP 8 规范
- 使用类型注解
- 编写文档字符串

### 前端 (TypeScript)
- 使用 TypeScript 严格模式
- 组件使用函数式组件 + Hooks
- 遵循 ESLint 规则

### 提交信息格式
```
<type>(<scope>): <subject>

<body>

<footer>
```

类型: feat, fix, docs, style, refactor, test, chore

## 本地开发

```bash
# 后端
cd backend
pip install -r requirements.txt
python main.py

# 前端
cd frontend
npm install
npm run dev
```

## 问题？

如有疑问，请在 Discussions 中提问。
