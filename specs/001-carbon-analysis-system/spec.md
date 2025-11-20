# Feature Specification: Carbon Emission Analysis System

**Feature Branch**: `001-carbon-analysis-system`
**Created**: 2025-11-20
**Status**: Draft
**Input**: User description: "做一个"碳排放量分析系统"，核心场景：1. 用户在 Web 对话框上传含碳排数据文件，系统立即返回折线/柱状趋势图，并给出政策合规性评分与减排建议。2. 用户可在同一页面与大模型对话，进一步追问"如果明年减排 10% 是否满足欧盟 CBAM"等细节。3. 系统能自动抓取政府/协会网站最新政策，也能由用户手动上传政策文件；所有政策文本集中向量化，供 LangChain 检索。4. 提供"政策网址管理"后台：增删改查政策源地址，支持一键"立即同步"。5. 提供"知识库管理"后台：查看、删除已上传政策文件，可重新触发向量化。6. 三级权限：超级管理员（后端硬编码唯一账号）、管理员（由超管任命）、普通用户；支持邮箱注册+邮箱验证码；管理员可审核新用户。7. 全站自适应布局，深色模式，首页大屏轮播图+三栏优势介绍；分析页左侧上传区、右侧趋势图+对话区，底部政策建议卡片。8. 所有业务数据永久保存，用户可随时重新打开历史报告并继续对话。9. 系统部署到 Docker 单容器即可一键启动，端口 8080，内置 SQLite，映射 ./data 目录实现数据持久化。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Upload Carbon Data and View Trends (Priority: P1)

As a user, I want to upload my carbon emission data file and immediately see a trend chart with policy compliance scores so that I can understand my current emission status and get recommendations.

**Why this priority**: This is the core functionality of the system - analyzing carbon data and providing visual feedback.

**Independent Test**: User can upload a CSV file with carbon data and see a trend chart rendered on the page.

**Acceptance Scenarios**:

1. **Given** a user is on the analysis page, **When** they upload a valid CSV file with carbon data, **Then** the system displays a trend chart with policy compliance scores.
2. **Given** a user has uploaded carbon data, **When** they view the chart, **Then** they see policy compliance scores and reduction recommendations.

---

### User Story 2 - Chat with LLM for Detailed Analysis (Priority: P2)

As a user, I want to chat with a large language model to get detailed analysis and ask specific questions about my carbon data so that I can get personalized recommendations.

**Why this priority**: This enhances the user experience by providing interactive analysis capabilities.

**Independent Test**: User can open the chat interface and ask questions about their carbon data.

**Acceptance Scenarios**:

1. **Given** a user is viewing their carbon data analysis, **When** they open the chat interface and ask "If I reduce emissions by 10% next year, will I meet EU CBAM requirements?", **Then** the system provides a detailed response based on the current data and policy knowledge.

---

### User Story 3 - Policy Management (Priority: P3)

As a user, I want the system to automatically crawl policy websites and allow me to upload policy documents so that the analysis is based on up-to-date regulatory information.

**Why this priority**: This ensures the system provides accurate and current policy compliance information.

**Independent Test**: User can add a policy URL and trigger synchronization, or upload a policy document.

**Acceptance Scenarios**:

1. **Given** a user is in the policy management section, **When** they add a new policy URL and click "Sync Now", **Then** the system crawls the website and updates the policy database.
2. **Given** a user has policy documents, **When** they upload a PDF document, **Then** the system processes and vectorizes the content for retrieval.

---

### User Story 4 - Admin Features (Priority: P4)

As an administrator, I want to manage users and monitor system activity so that I can ensure proper access control and system health.

**Why this priority**: This is essential for system security and maintenance.

**Independent Test**: Admin user can access admin dashboard and manage users.

**Acceptance Scenarios**:

1. **Given** an admin user is logged in, **When** they access the admin dashboard, **Then** they can view user accounts and approve new registrations.
2. **Given** an admin is on the dashboard, **When** they view the audit log, **Then** they see a record of all sensitive operations.

### Edge Cases

- What happens when the uploaded file exceeds 50MB?
- How does system handle invalid file formats?
- What happens when the policy website is unavailable?

## Requirements *(mandatory)*

Based on the MP Constitution v1.1.0, all specifications must incorporate these mandatory requirements:

### Functional Requirements

- **FR-001**: System MUST use Python≥3.11 with Flask (v2.x) and LangChain (v0.1.x) for backend, Vue3 with Tailwind for frontend
- **FR-002**: System MUST encrypt all passwords with bcrypt and store in hashed_password field
- **FR-003**: System MUST implement JWT tokens with maximum 24-hour expiration
- **FR-004**: UI MUST default to Chinese language with dark/light mode switching capability
- **FR-005**: System MUST implement responsive design compatible with mobile devices (≤576px)
- **FR-006**: File uploads MUST be limited to 50MB maximum
- **FR-007**: Carbon emission data uploads MUST accept only .csv (text/csv) or .xlsx (application/vnd.openxmlformats-officedocument.spreadsheetml.sheet) formats
- **FR-008**: Policy document uploads MUST accept only .pdf (application/pdf), .docx (application/vnd.openxmlformats-officedocument.wordprocessingml.document), or .txt (text/plain) formats
- **FR-009**: Policy URL database and knowledge base MUST implement multi-tenant isolation by group_id
- **FR-010**: Super administrators MUST see global content; regular users MUST only see approved entries
- **FR-011**: System MUST log all sensitive operations (password reset, role changes, knowledge base deletion) to audit_log table
- **FR-012**: System MUST support offline mode for local knowledge base analysis when MCP crawler fails

### Key Entities *(include if feature involves data)*

- **EmissionData**: Represents carbon emission records with date and emission values
- **Policy**: Represents policy URLs that can be crawled
- **PolicyDocument**: Represents uploaded policy documents
- **User**: Represents system users with roles and permissions
- **ChatHistory**: Represents conversation history between user and LLM

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can upload carbon data and see analysis results within 10 seconds
- **SC-002**: System handles 100 concurrent users analyzing data without degradation
- **SC-003**: 90% of users successfully complete primary analysis task on first attempt
- **SC-004**: Reduce manual policy research time by 75% through automated crawling