<!-- Sync Impact Report:
Version change: 1.0.0 → 1.1.0
Modified principles:
- I. Technology Stack Lock-in: Added explicit version requirements for Flask and LangChain
- IV. File Upload Constraints: Clarified acceptable file formats with specific MIME type guidance
- V. Data Isolation: Enhanced description of multi-tenant access controls
Added sections:
None
Templates requiring updates:
- .specify/templates/plan-template.md ✅ updated
- .specify/templates/spec-template.md ✅ updated
- .specify/templates/tasks-template.md ✅ updated
Deferred items:
- RATIFICATION_DATE: TODO(RATIFICATION_DATE): Original adoption date needs to be determined
-->

# MP Constitution

## Core Principles

### I. Technology Stack Lock-in
Backend MUST use Python≥3.11 with Flask (v2.x) and LangChain (v0.1.x), with SQLite as database. Frontend MUST use Vue3 with Tailwind CSS. No other languages or heavy databases are permitted.

### II. Security Requirements
All passwords MUST be encrypted with bcrypt and stored in users table hashed_password field. JWT tokens MUST have expiration time no greater than 24 hours.

### III. UI/UX Requirements
UI MUST be in Chinese language by default, with support for dark/light mode switching. Layout MUST be responsive using either Bootstrap or Tailwind, ensuring proper display on mobile devices (≤576px screen width).

### IV. File Upload Constraints
Each file upload MUST be limited to 50 MB maximum. Carbon emission data files MUST be restricted to .csv (text/csv) or .xlsx (application/vnd.openxmlformats-officedocument.spreadsheetml.sheet) formats. Policy documents MUST only accept .pdf (application/pdf), .docx (application/vnd.openxmlformats-officedocument.wordprocessingml.document), or .txt (text/plain) formats.

### V. Data Isolation
Policy URL database and knowledge base content MUST be isolated by tenant (group_id). Super administrators MUST see global content, while regular users MUST only see approved entries. Access controls MUST be enforced at both API and database levels.

## Additional Constraints

All sensitive operations (password reset, role changes, knowledge base deletion) MUST be logged in audit_log table with fields: operator, action, target, ip, ua, timestamp.

## System Requirements

System MUST support "offline mode" where even if MCP crawler fails, the system can still perform analysis using local knowledge base and notify the user appropriately.

## Governance

Constitution supersedes all other practices. Amendments require documentation, approval, and migration plan. All PRs and reviews MUST verify compliance with these principles. Refer to implementation guidance in .specify/templates/ for runtime development practices.

**Version**: 1.1.0 | **Ratified**: TODO(RATIFICATION_DATE): Original adoption date needs to be determined | **Last Amended**: 2025-11-20