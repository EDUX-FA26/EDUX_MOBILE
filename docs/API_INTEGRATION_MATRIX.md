# EDUX-MOBILE — API Integration Matrix

Mọi endpoint dưới đây được đối chiếu trực tiếp từ `EDUX-BACKEND/src/app.js`, `EDUX-BACKEND/src/modules/**/*.routes.js` và `EDUX-FRONTEND/src/services/*.js`.

- **Base URL**: `EXPO_PUBLIC_API_URL` (ví dụ `http://192.168.1.100:5000/api`)
- **Auth Header**: `Authorization: Bearer <accessToken>`
- **Tenant Header**: `X-School-Id: <schoolId>` bắt buộc với mọi API `schoolScoped: true`.

Danh mục này bao gồm các endpoint đang dùng và các endpoint có sẵn cho những phần còn triển khai. Xem [Development Checklist](DEVELOPMENT_CHECKLIST.md) để biết trạng thái giao diện tương ứng.

## 1. Auth & Account
| Method | Path | `schoolScoped` | Request / Query Schema | Backend Source |
|---|---|---|---|---|
| `POST` | `/auth/login` | No | `{ identifier, password }` | `auth.routes.js` |
| `POST` | `/auth/google` | No | `{ credential }` | `auth.routes.js` |
| `POST` | `/auth/refresh-token` | No | `{ refreshToken }` | `auth.routes.js` |
| `POST` | `/auth/forgot-password` | No | `{ email }` | `auth.routes.js` |
| `POST` | `/auth/reset-password` | No | `{ token, new_password }` | `auth.routes.js` |
| `POST` | `/auth/logout` | No | Auth header | `auth.routes.js` |
| `POST` | `/auth/first-login-change-password` | No | `{ current_password, new_password, confirm_password }` | `auth.routes.js` |
| `PATCH` | `/auth/change-password` | No | `{ old_password, new_password }` | `auth.routes.js` |
| `PATCH` | `/users/me/password` | No | `{ old_password, new_password }` | `users.routes.js` |
| `GET` | `/users/me` | Yes | - | `users.routes.js` |
| `PATCH` | `/users/me` | Yes | `updateProfileSchema` | `users.routes.js` |

## 2. Schools & Public Registration
| Method | Path | `schoolScoped` | Request / Query Schema | Backend Source |
|---|---|---|---|---|
| `GET` | `/schools/mine` | No | - | `schools.routes.js` |
| `GET` | `/schools/context` | Header `X-School-Id` | - | `schools.routes.js` |
| `GET` | `/schools/settings` | Yes | - | `schools.routes.js` |
| `PUT` | `/schools/setup` | Yes | Setup payload | `schools.routes.js` |
| `PATCH` | `/schools/settings` | Yes | Settings payload | `schools.routes.js` |
| `GET` | `/schools/billing/plans` | Yes | - | `schools.routes.js` |
| `POST` | `/schools/billing/checkout` | Yes | `{ plan_id, billing_cycle }` | `schools.routes.js` |
| `GET` | `/schools/billing/status/:orderCode` | Yes | - | `schools.routes.js` |
| `GET` | `/public/plans` | No | - | `publicRegistration.routes.js` |
| `POST` | `/public/registrations` | No | `{ school_name, admin_email, plan_id, billing_cycle, terms_accepted }` | `publicRegistration.routes.js` |
| `GET` | `/public/registrations/:id` | Header `X-Registration-Token` | - | `publicRegistration.routes.js` |
| `POST` | `/public/registrations/:id/resend-email-verification` | Header `X-Registration-Token` | - | `publicRegistration.routes.js` |
| `POST` | `/public/registrations/:id/checkout` | Header `X-Registration-Token` | - | `publicRegistration.routes.js` |
| `POST` | `/public/registrations/:id/resend-activation` | Header `X-Registration-Token` | - | `publicRegistration.routes.js` |
| `POST` | `/public/verify-school-email` | No | `{ token }` | `publicRegistration.routes.js` |
| `GET` | `/public/school-admin-activation` | No | Query `{ token }` | `publicRegistration.routes.js` |
| `POST` | `/public/school-admin-activation` | No | `{ token, password }` | `publicRegistration.routes.js` |

## 3. Dashboards, Search, Notifications & Forum
| Method | Path | `schoolScoped` | Notes | Backend Source |
|---|---|---|---|---|
| `GET` | `/dashboards` | Yes | Role determined from school membership | `dashboard.routes.js` |
| `GET` | `/dashboards/notifications` | Yes | Top 5 + unreadCount | `dashboard.routes.js` |
| `GET` | `/notifications` | Yes | Query pagination | `notifications.routes.js` |
| `GET` | `/notifications/unread` | Yes | Query pagination | `notifications.routes.js` |
| `PUT` | `/notifications/:id/read` | Yes | Note: `PUT`, not `PATCH` | `notifications.routes.js` |
| `PUT` | `/notifications/read-all` | Yes | `PUT` | `notifications.routes.js` |
| `GET` | `/search` | Yes | Query `{ q, type, ... }` | `search.routes.js` |
| `GET` | `/forum/schools` | Yes | - | `forum.routes.js` |
| `GET` | `/forum/stats/me` | Yes | - | `forum.routes.js` |
| `GET` | `/forum/posts` | Yes | Query filters | `forum.routes.js` |
| `GET` | `/forum/posts/:id` | Yes | - | `forum.routes.js` |
| `POST` | `/forum/posts` | Yes | Post create | `forum.routes.js` |
| `PATCH` | `/forum/posts/:id` | Yes | Post update | `forum.routes.js` |
| `DELETE` | `/forum/posts/:id` | Yes | Post delete | `forum.routes.js` |
| `POST` | `/forum/posts/:id/like` | Yes | Toggle like | `forum.routes.js` |
| `POST` | `/forum/posts/:id/comments` | Yes | Create comment | `forum.routes.js` |
| `DELETE` | `/forum/comments/:commentId` | Yes | Delete comment | `forum.routes.js` |

## 4. Classes, Materials, Assignments, Submissions & Grading (Core AI)
| Method | Path | `schoolScoped` | Payload / Multipart Notes | Backend Source |
|---|---|---|---|---|
| `GET` | `/classes` | Yes | Query `studentId`, `lecturerId`, `limit` | `classes.routes.js` |
| `GET` | `/classes/:id` | Yes | Class details | `classes.routes.js` |
| `GET` | `/classes/:id/members` | Yes | Class members | `classes.routes.js` |
| `GET` | `/classes/:id/slots` | Yes | Schedule slots | `classes.routes.js` |
| `GET` | `/classes/:id/health/snapshot` | Yes | Lecturer/Admin | `classes.routes.js` |
| `POST` | `/classes/:id/health/notify` | Yes | Lecturer/Admin | `classes.routes.js` |
| `GET` | `/classes/:id/ai-advisor` | Yes | Lecturer/Admin | `classes.routes.js` |
| `POST` | `/classes/:id/ai-advisor/refresh` | Yes | Lecturer/Admin | `classes.routes.js` |
| `GET` | `/classes/:classId/materials` | Yes | Class materials list | `classMaterial.routes.js` |
| `POST` | `/classes/:classId/materials` | Yes | Multipart `file` | `classMaterial.routes.js` |
| `GET` | `/materials/classes/:id/download` | Yes | Presigned URL | `classMaterial.routes.js` |
| `DELETE` | `/materials/classes/:id` | Yes | Delete class material | `classMaterial.routes.js` |
| `GET` | `/slots/:slotId/materials` | Yes | Slot materials | `classMaterial.routes.js` |
| `POST` | `/lecturer/slots/:slotId/materials` | Yes | Multipart `file` | `classMaterial.routes.js` |
| `GET` | `/assignments` | Yes | Query `class_id`, `publish_status`, `page`, `limit` | `assignment.routes.js` |
| `POST` | `/assignments` | Yes | FormData/JSON `createAssignmentSchema` | `assignment.routes.js` |
| `GET` | `/assignments/:id` | Yes | Detail + materials + rubric_configs | `assignment.routes.js` |
| `PATCH` | `/assignments/:id` | Yes | Update assignment | `assignment.routes.js` |
| `PATCH` | `/assignments/:id/publish-status` | Yes | `{ publish_status }` | `assignment.routes.js` |
| `DELETE` | `/assignments/:id` | Yes | Delete assignment | `assignment.routes.js` |
| `GET` | `/assignments/:assignmentId/materials/:materialId/download` | Yes | Presigned URL | `assignmentMaterial.routes.js` |
| `GET` | `/submissions/my-submissions` | Yes | Query `assignment_id` | `submission.routes.js` |
| `GET` | `/submissions/assignments/:assignmentId/my-submission` | Yes | Student own submission | `submission.routes.js` |
| `GET` | `/submissions/assignments/:assignmentId` | Yes | Lecturer/Admin submissions list | `submission.routes.js` |
| `GET` | `/submissions/:id` | Yes | Query `include_history=true` | `submission.routes.js` |
| `GET` | `/submissions/:id/file-content` | Yes | Text proxy for code files | `submission.routes.js` |
| `GET` | `/submissions/:id/files/:fileId` | Yes | Presigned download URL | `submission.routes.js` |
| `POST` | `/submissions/:assignmentId/draft` | Yes | Multipart `files`, `note`, `is_draft`, `no_ai_used`, `no_ai_note` | `submission.routes.js` |
| `POST` | `/submissions/:assignmentId/draft-file` | Yes | Multipart `file` (`upload.any()`) | `submission.routes.js` |
| `DELETE` | `/submissions/:assignmentId/draft-file` | Yes | Remove draft file | `submission.routes.js` |
| `PATCH` | `/submissions/:assignmentId/draft-declarations` | Yes | `{ scopes, ai_declarations, note, no_ai_used, no_ai_note }` | `submission.routes.js` |
| `PATCH` | `/submissions/:assignmentId/supplement-declarations` | Yes | Supplement AI Audit Log | `submission.routes.js` |
| `POST` | `/submissions/:assignmentId/sanity-check` | Yes | Timeout 120s | `submission.routes.js` |
| `POST` | `/submissions/:assignmentId/submit-final` | Yes | Multipart `files`, `note`, `no_ai_used`, `no_ai_note` | `submission.routes.js` |
| `PATCH` | `/submissions/:id/review` | Yes | `{ status, resubmit_reason, note, feedback }` | `submission.routes.js` |
| `POST` | `/submissions/:submissionId/ai-rubric` | Yes | Timeout 120s AI Rubric Audit | `submission.routes.js` |
| `GET` | `/submissions/:submissionId/ai-rubric` | Yes | Cached/existing AI evaluation | `submission.routes.js` |
| `POST` | `/grades` | Yes | `{ submissionId, score, maxScore, feedback, rubrics, isDraft, aiCompliance, reviewTopics }` | `grading.routes.js` |
| `PATCH` | `/grades/:id` | Yes | Partial grade update | `grading.routes.js` |
| `GET` | `/grades/:id` | Yes | View grade | `grading.routes.js` |
| `GET` | `/gradebooks/:classId` | Yes | View class gradebook | `grading.routes.js` |
| `GET` | `/gradebooks/:classId/export` | Yes | Binary xlsx/csv export | `grading.routes.js` |
| `GET/PATCH` | `/grades/submissions/:submissionId/review-topics` | Yes | Lecturer-approved review topics | `grading.routes.js` |

## 5. AI Chat, Flashcards, Learning, Focus, Todos & Projects
| Method | Path | `schoolScoped` | Notes | Backend Source |
|---|---|---|---|---|
| `POST` | `/ai-chat` | Yes (Student) | `{ message }` | `aiChat.routes.js` |
| `GET/POST/PUT/DELETE` | `/flashcards/decks*` | Yes | CRUD, publish, `complete`, `class-access`, `study`, `reviews/stats` | `flashcards.routes.js` |
| `POST` | `/flashcards/cards/:cardId/reviews` | Yes | `{ result: 'again' \| 'hard' \| 'good' \| 'easy' }` | `flashcards.routes.js` |
| `POST/GET` | `/flashcards/decks/:deckId/tests`, `/flashcards/tests/:testId*` | Yes | `submit` uses `{ answers: [{ flashcard_id, answer }] }` | `flashcardsTest.routes.js` |
| `GET/POST` | `/learning/*` | Yes | Profile, topic performance, study-plan preview/generate/days/submit/insights/feedback, streak, heatmap | `learning.routes.js` |
| `GET/POST/PATCH/PUT` | `/focus/*` | **No** | Global user focus sessions, stats & preferences | `focus.routes.js` |
| `GET/POST/PATCH/DELETE` | `/todos*` | Yes | CRUD, status, stats, `study-plan-suggestions`, `from-study-plan` | `todos.routes.js` |
| `GET/POST/PATCH/DELETE` | `/projects*` | Yes | Projects, invitations, Kanban tasks & atomic `move` | `projects.routes.js`, `tasks.routes.js` |

## 6. School Admin, Manager & Superadmin
| Method | Path | `schoolScoped` | Notes | Backend Source |
|---|---|---|---|---|
| `GET/POST/PATCH` | `/admin/users*` | Yes | List, create, update, suspend, activate, `import-list` | `admin.routes.js` |
| `GET/POST/PATCH/DELETE` | `/admin/departments*` | Yes | Department CRUD | `admin.routes.js` |
| `GET/POST/PATCH/DELETE` | `/admin/classes*` | Yes | Class CRUD, lecturers, students, slots, `import`, `auto-assign` | `admin.routes.js` |
| `GET/POST` | `/admin/notifications*` | Yes | School history & broadcast (`all`, `student`, `lecturer`, `school_admin`) | `admin.routes.js` |
| `GET/POST/PATCH` | `/semesters*` | Yes | `current`, CRUD, `activate`, `close`, `reopen`, `lock` | `semesters.routes.js` |
| `GET/POST/PATCH/DELETE` | `/subjects*` | Yes | CRUD + `restore` | `subjects.routes.js` |
| `GET/POST/PATCH/PUT/DELETE` | `/topics*` | Yes | Canonical topics, proposals, aliases, review | `topics.routes.js` |
| `GET` | `/reports/*` | Yes | `system`, `ai-usage`, `audit-logs`, binary exports | `reports.routes.js` |
| `GET` | `/platform/me` | No | Verify superadmin/manager | `platform.routes.js` |
| `GET/POST/PATCH/DELETE` | `/platform/managers*` | No | Superadmin only | `platform.routes.js` |
| `GET/POST/PATCH/DELETE` | `/platform/plans*` | No | Read for both, mutate Superadmin only | `platform.routes.js` |
| `GET` | `/platform/revenue` | No | Superadmin revenue analytics | `platform.routes.js` |
| `GET` | `/platform/audit-logs` | No | Superadmin audit logs | `platform.routes.js` |
| `GET/POST` | `/platform/schools*` | No | List, create, invitations, lock, unlock, suspend, restore, delete | `platform.routes.js` |
| `GET/POST` | `/platform/subscriptions*` | No | List + `remind` | `platform.routes.js` |
| `GET/POST` | `/platform/transactions`, `/platform/refunds*` | No | Transactions list, refund list/approve/reject/execute | `platform.routes.js` |
| `GET/PUT/POST` | `/platform/notifications*` | No | Platform notifications & `broadcast` | `platform.routes.js`, `platformNotifications.routes.js` |
