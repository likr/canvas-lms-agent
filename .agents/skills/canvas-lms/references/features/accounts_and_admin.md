# Accounts & Admin Reference - Canvas LMS

This reference guide covers system administration, LTI integrations, student information system (SIS) imports, analytics, course migrations, blueprints, and reports.

---

## Accounts, Admins & Roles

These endpoints are restricted to Canvas system administrators.

### 1. Accounts & Roles
- **`GET /api/v1/accounts`**: Lists accounts accessible to the calling user.
- **`GET /api/v1/accounts/:id`**: Retrieves details for a specific account.
- **`GET /api/v1/accounts/:account_id/roles`**: Lists roles available to an account.
  - *Parameters*: `account_id` (path), optional `state[]`, `show_inherited` (query).

### 2. Administrators
- **`GET /api/v1/accounts/:account_id/admins`**: Lists account administrators.
  - *Parameters*: `account_id` (path).
- **`POST /api/v1/accounts/:account_id/admins`**: Promotes a user to administrator.
  - *Parameters*: `account_id` (path); `user_id`, optional `role`, `role_id`, `send_confirmation` (body).
- **`DELETE /api/v1/accounts/:account_id/admins/:user_id`**: Demotes an administrator.
  - *Parameters*: `account_id`, `user_id` (path); optional `role`, `role_id` (query).

---

## Course Admin & Data Migrations

Used by teachers or admins to copy, sync, or configure courses.

### 1. Blueprint Courses
Blueprint courses allow master templates to sync content to associated courses.
- **`GET /api/v1/courses/:course_id/blueprint_templates/:template_id`**: Retrieves details for a blueprint template (pass `"default"` as `:template_id` for the course's default blueprint template).
  - *Parameters*: `course_id`, `template_id` (path).
- **`POST /api/v1/courses/:course_id/blueprint_templates/:template_id/migrations`**: Triggers a content sync from the template to child courses.
  - *Parameters*: `course_id`, `template_id` (path); optional `comment`, `send_notification`, `copy_settings`, `send_item_notifications`, `publish_after_initial_sync` (body).

### 2. Content Migrations
Imports course content from packages (zip, IMS Common Cartridge, other courses).
- **`GET /api/v1/courses/:course_id/content_migrations`**: Lists migrations for a course.
  - *Parameters*: `course_id` (path).
- **`POST /api/v1/courses/:course_id/content_migrations`**: Starts a content import.
  - *Parameters*: `course_id` (path); `migration_type` (e.g., `canvas_cartridge_importer`, `common_cartridge_importer`) (body).

---

## Reports & Analytics

Used to extract audit data, participation statistics, and grade distributions.

### 1. Generating Reports
Reports are processed asynchronously. First start the report, then poll the status until complete.
- **`POST /api/v1/courses/:course_id/reports/:report_type`** / **`POST /api/v1/accounts/:account_id/reports/:report`**: Triggers a report run.
  - *Parameters*: `course_id`/`account_id`, `report_type`/`report` (e.g., `"grade_export"`) (path).
- **`GET /api/v1/courses/:course_id/reports/:report_type/:id`** / **`GET /api/v1/accounts/:account_id/reports/:report/:id`**: Poll these endpoints to check if the course or account report file is ready.
  - *Returns*: Report object with `status` (`completed`, `running`) and `file_url`.

### 2. Analytics
- **`GET /api/v1/courses/:course_id/analytics/activity`**: Returns daily page view hits and participation numbers.
- **`GET /api/v1/courses/:course_id/analytics/assignments`**: Returns distribution of grades for the course.
- **`GET /api/v1/courses/:course_id/analytics/student_summaries`**: Summarizes grades and participation per student.
  - *Parameters*: `course_id` (path).

---

## Integrations (SIS, LTI & External Tools)

Configures third-party integrations and batch imports.

### 1. SIS Imports
- **`POST /api/v1/accounts/:account_id/sis_imports`**: Uploads CSV files to provision users, courses, sections, and enrollments in bulk.
  - *Parameters*: `account_id` (path); `import_type`, `attachment` (CSV file data) (body).
- **`GET /api/v1/accounts/:account_id/sis_imports/:id`**: Retrieves status of a SIS import thread.

### 2. External Tools (LTI)
- **`GET /api/v1/courses/:course_id/external_tools`**: Lists LTI tools installed in the course.
  - *Parameters*: `course_id` (path).
- **`POST /api/v1/courses/:course_id/external_tools`**: Installs a new LTI external tool.
  - *Parameters*: `course_id` (path); `name`, `consumer_key`, `shared_secret`, `config_type` (body).
