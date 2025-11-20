# 碳排放量分析系统

## 项目概述

碳排放量分析系统是一个Web应用程序，允许用户上传碳排放数据文件，可视化趋势，与大型语言模型对话进行详细分析，并管理政策文档。

## 功能特性

1. **碳排放数据分析**：上传CSV/XLSX文件并生成趋势图表
2. **AI对话**：与大型语言模型对话获取详细分析和建议
3. **政策管理**：自动抓取政策网站或手动上传政策文档
4. **多级权限**：超级管理员、管理员和普通用户的权限管理
5. **响应式设计**：支持深色/浅色模式，适配各种设备

## 技术栈

- **后端**：Python 3.11, Flask 2.x, LangChain, SQLite
- **前端**：Vue3, Tailwind CSS, ECharts
- **向量数据库**：Chroma
- **部署**：Docker单容器部署

## 快速开始

### 环境要求

- Python 3.11+
- Node.js 16+
- Docker (可选，用于部署)

### 本地开发

1. **克隆项目**：
   ```bash
   git clone <repository-url>
   cd carbon-emission-analysis-system
   ```

2. **设置后端**：
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # Linux/Mac
   # 或
   venv\Scripts\activate  # Windows
   
   pip install -r requirements.txt
   ```

3. **设置前端**：
   ```bash
   cd frontend
   npm install
   ```

4. **运行开发服务器**：
   ```bash
   # 后端 (在backend目录中)
   python app.py
   
   # 前端 (在frontend目录中)
   npm run dev
   ```

### Docker部署

```bash
docker-compose up -d
```

访问 `http://localhost:8080`

## 项目结构

```
.
├── backend/
│   ├── src/
│   │   ├── api/          # API端点
│   │   ├── models/       # 数据模型
│   │   ├── services/     # 业务逻辑
│   │   ├── middleware/   # 中间件
│   │   └── utils/        # 工具函数
│   ├── app.py            # 应用入口
│   └── requirements.txt  # Python依赖
├── frontend/
│   ├── src/
│   │   ├── components/   # Vue组件
│   │   ├── pages/        # 页面组件
│   │   └── services/     # 前端服务
│   └── package.json      # Node.js依赖
├── data/                 # 数据目录 (SQLite数据库, Chroma向量库等)
├── specs/                # 功能规范和任务列表
└── docs/                 # 文档
```

## 配置说明

### 环境变量

- `SECRET_KEY`：Flask密钥
- `JWT_SECRET_KEY`：JWT密钥
- `DATABASE_URL`：数据库URL
- `OPENAI_API_KEY`：OpenAI API密钥 (可选，用于LLM功能)

### 文件上传限制

- 最大文件大小：50MB
- 碳排放数据文件：CSV, XLSX
- 政策文档：PDF, DOCX, TXT

## 测试

### 后端测试

```bash
cd backend
python -m pytest tests/ --cov=src --cov-report=html
```

### 前端测试

```bash
cd frontend
npm test
```

### E2E测试

```bash
cd frontend
npx cypress run
```

## 贡献

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启Pull Request

## 许可证

本项目采用MIT许可证 - 查看[LICENSE](LICENSE)文件了解详情

## 联系方式

项目维护者：[Your Name] - [your-email@example.com]

项目链接：[https://github.com/yourusername/carbon-emission-analysis-system](https://github.com/yourusername/carbon-emission-analysis-system)