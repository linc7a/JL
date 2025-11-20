# Tasks: Carbon Emission Analysis System

**Input**: Design documents from `/specs/001-carbon-analysis-system/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: The examples below include test tasks. Tests are OPTIONAL - only include them if explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

Per MP Constitution v1.1.0, all tasks must consider these principle-driven requirements:
- Security: All tasks involving user data or authentication must implement bcrypt password encryption
- Multi-tenancy: Tasks handling policy or knowledge data must implement group_id isolation
- Audit Logging: Tasks performing sensitive operations must include audit_log entries
- Offline Support: Tasks interacting with external services should plan for offline fallbacks
- File Handling: Tasks managing uploads must enforce size/format constraints with specific MIME type validation

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- **Web app**: `backend/src/`, `frontend/src/`
- **Mobile**: `api/src/`, `ios/src/` or `android/src/`
- Paths shown below assume single project - adjust based on plan.md structure

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create project structure per implementation plan
- [ ] T002 Initialize Python project with Flask dependencies
- [ ] T003 [P] Configure linting and formatting tools (flake8, black)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T004 Setup database schema and migrations framework with audit_log table (operator, action, target, ip, ua, timestamp)
- [ ] T005 [P] Implement authentication/authorization framework with bcrypt password encryption and JWT (≤24h expiration)
- [ ] T006 [P] Setup API routing and middleware structure
- [ ] T007 Create base models/entities that all stories depend on
- [ ] T008 Configure error handling and logging infrastructure
- [ ] T009 Setup environment configuration management

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Upload Carbon Data and View Trends (Priority: P1) 🎯 MVP

**Goal**: Users can upload carbon emission data files and immediately see trend charts with policy compliance scores

**Independent Test**: User can upload a CSV file with carbon data and see a trend chart rendered on the page

### Tests for User Story 1 (OPTIONAL - only if tests requested) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T010 [P] [US1] Contract test for file upload endpoint in tests/contract/test_upload.py
- [ ] T011 [P] [US1] Integration test for CSV parsing service in tests/integration/test_csv_parser.py

### Implementation for User Story 1

- [ ] T012 [P] [US1] Create EmissionData model in backend/src/models/emission_data.py
- [ ] T013 [P] [US1] Create Policy model in backend/src/models/policy.py
- [ ] T014 [US1] Implement CSV/XLSX parsing service in backend/src/services/file_parser.py
- [ ] T015 [US1] Implement chart generation service in backend/src/services/chart_service.py
- [ ] T016 [US1] Implement file upload endpoint in backend/src/api/upload.py
- [ ] T017 [US1] Add validation and error handling for file uploads
- [ ] T018 [US1] Create upload page in frontend/src/pages/UploadPage.vue
- [ ] T019 [US1] Create chart display component in frontend/src/components/ChartCard.vue
- [ ] T020 [US1] Add logging for user story 1 operations

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Chat with LLM for Detailed Analysis (Priority: P2)

**Goal**: Users can chat with a large language model to get detailed analysis and recommendations

**Independent Test**: User can open the chat interface and ask questions about their carbon data

### Tests for User Story 2 (OPTIONAL - only if tests requested) ⚠️

- [ ] T021 [P] [US2] Contract test for chat endpoint in tests/contract/test_chat.py
- [ ] T022 [P] [US2] Integration test for LangChain agent in tests/integration/test_langchain_agent.py

### Implementation for User Story 2

- [ ] T023 [P] [US2] Create ChatHistory model in backend/src/models/chat_history.py
- [ ] T024 [US2] Implement LangChain Agent with tools in backend/src/services/llm_agent.py
- [ ] T025 [US2] Implement chat endpoint in backend/src/api/chat.py
- [ ] T026 [US2] Create chat interface component in frontend/src/components/ChatCard.vue
- [ ] T027 [US2] Integrate with User Story 1 components (display chat next to charts)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Policy Management (Priority: P3)

**Goal**: System can automatically crawl policy websites and allow manual upload of policy documents

**Independent Test**: User can add a policy URL and trigger synchronization, or upload a policy document

### Tests for User Story 3 (OPTIONAL - only if tests requested) ⚠️

- [ ] T028 [P] [US3] Contract test for policy management endpoints in tests/contract/test_policy.py
- [ ] T029 [P] [US3] Integration test for policy crawling in tests/integration/test_crawler.py

### Implementation for User Story 3

- [ ] T030 [P] [US3] Create PolicyDocument model in backend/src/models/policy_document.py
- [ ] T031 [US3] Implement policy crawling service using MCP in backend/src/services/policy_crawler.py
- [ ] T032 [US3] Implement policy document upload service in backend/src/services/policy_upload.py
- [ ] T033 [US3] Implement Chroma vectorization service in backend/src/services/vector_service.py
- [ ] T034 [US3] Implement policy management endpoints in backend/src/api/policy.py
- [ ] T035 [US3] Create policy management pages in frontend/src/pages/PolicyManagement.vue

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: User Story 4 - Admin Features (Priority: P4)

**Goal**: Provide administrator features for user management and system monitoring

**Independent Test**: Admin user can access admin dashboard and manage users

### Tests for User Story 4 (OPTIONAL - only if tests requested) ⚠️

- [ ] T036 [P] [US4] Contract test for admin endpoints in tests/contract/test_admin.py
- [ ] T037 [P] [US4] Integration test for role-based access control in tests/integration/test_rbac.py

### Implementation for User Story 4

- [ ] T038 [P] [US4] Create User model in backend/src/models/user.py
- [ ] T039 [P] [US4] Create Role model in backend/src/models/role.py
- [ ] T040 [US4] Implement role-based access control middleware in backend/src/middleware/rbac.py
- [ ] T041 [US4] Implement admin endpoints in backend/src/api/admin.py
- [ ] T042 [US4] Create admin dashboard pages in frontend/src/pages/AdminDashboard.vue

**Checkpoint**: Admin features should be functional

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T043 [P] Documentation updates in docs/
- [ ] T044 Code cleanup and refactoring
- [ ] T045 Performance optimization across all stories
- [ ] T046 [P] Unit tests ensuring ≥85% coverage per MP Constitution
- [ ] T047 [P] Interface tests using pytest + Flask client per MP Constitution
- [ ] T048 [P] End-to-end tests covering "register-login-upload-analyze-chat" flow with Cypress per MP Constitution
- [ ] T049 Security hardening
- [ ] T050 Run quickstart.md validation including offline mode functionality

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - May integrate with US1 but should be independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - May integrate with US1/US2 but should be independently testable
- **User Story 4 (P4)**: Can start after Foundational (Phase 2) - Independent admin functionality

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation
- Models before services
- Services before endpoints
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together (if tests requested):
Task: "Contract test for file upload endpoint in tests/contract/test_upload.py"
Task: "Integration test for CSV parsing service in tests/integration/test_csv_parser.py"

# Launch all models for User Story 1 together:
Task: "Create EmissionData model in backend/src/models/emission_data.py"
Task: "Create Policy model in backend/src/models/policy.py"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
   - Developer D: User Story 4
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence