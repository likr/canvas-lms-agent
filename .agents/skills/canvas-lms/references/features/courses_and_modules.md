# Courses & Modules Reference - Canvas LMS

This reference guide covers operations related to courses, sections, enrollments, learning modules, wiki pages, files, and rubrics.

---

## Courses, Sections & Enrollments

### 1. View Courses
- **`GET /api/v1/courses`**: Lists the active courses for the authenticated user.
  - *Returns*: A list of Course objects (including `id`, `name`, `course_code`).
  - *Usage*: Use this at the beginning of any workflow to resolve course IDs.
- **`GET /api/v1/courses/:id`**: Retrieves details of a specific course.
  - *Parameters*: `id` (Course ID) (path).

### 2. Sections & Enrollments
- **`GET /api/v1/courses/:course_id/sections`**: Lists all sections in a course.
  - *Parameters*: `course_id` (path).
  - *Usage*: Essential for managing students grouped by sections.
- **`GET /api/v1/courses/:course_id/enrollments`**: Lists all enrollments in a course or section.
  - *Parameters*: `course_id` (path); optional `type[]` (e.g., `StudentEnrollment`, `TeacherEnrollment`, `TaEnrollment`), `state[]` (e.g., `active`) (query).
  - *Usage*: Used to inspect who is enrolled in what capacity.

---

## Modules

Modules group course materials (assignments, files, pages, URLs) into learning sequences.

### 1. View Modules
- **`GET /api/v1/courses/:course_id/modules`**: Lists modules in a course.
  - *Parameters*: `course_id` (path); `include[]` (pass `"items"` to include inline module items containing item IDs, types, and content titles) (query).
  - *Example (`call_canvas_api_get`)*:
    ```json
    {
      "path": "/api/v1/courses/12345/modules",
      "query_params": {
        "include[]": ["items"]
      }
    }
    ```
- **`GET /api/v1/courses/:course_id/modules/:id`**: Retrieves details for a specific module.
  - *Parameters*: `course_id`, `id` (Module ID) (path).

### 2. Manage Modules (Teacher Only)
Pass module fields as a nested `module` object inside `body_params`.
- **`POST /api/v1/courses/:course_id/modules`**: Creates a new module.
  - *Parameters*: `course_id` (path); nested `module` object (`name`, optional `unlock_at`, `position`) in `body_params`.
- **`PUT /api/v1/courses/:course_id/modules/:id`**: Updates an existing module.
  - *Parameters*: `course_id`, `id` (path); nested `module` object (`name`, `published`, etc.) in `body_params`.
- **`DELETE /api/v1/courses/:course_id/modules/:id`**: Deletes a module.
  - *Parameters*: `course_id`, `id` (path).

---

## Pages (Wiki Pages)

Wiki pages contain lecture notes, syllabus pages, and informational text.

### 1. View Pages
- **`GET /api/v1/courses/:course_id/pages`**: Lists wiki pages in a course.
  - *Parameters*: `course_id` (path).
- **`GET /api/v1/courses/:course_id/pages/:url_or_id`**: Retrieves the detailed content (HTML body) of a page.
  - *Parameters*: `course_id`, `url_or_id` (the URL slug or page ID) (path).
  - *Usage*: Mandatory to read course details or syllabus details if they are hosted on a wiki page.

### 2. Manage Pages (Teacher Only)
Pass page fields as a nested `wiki_page` object inside `body_params`.
- **`POST /api/v1/courses/:course_id/pages`**: Creates a new wiki page.
  - *Parameters*: `course_id` (path); nested `wiki_page` object (`title`, `body`, `published`) in `body_params`.
- **`PUT /api/v1/courses/:course_id/pages/:url_or_id`**: Updates an existing wiki page.
  - *Parameters*: `course_id`, `url_or_id` (path); nested `wiki_page` object (`body`, `title`, etc.) in `body_params`.
- **`DELETE /api/v1/courses/:course_id/pages/:url_or_id`**: Deletes a wiki page.
  - *Parameters*: `course_id`, `url_or_id` (path).

---

## Files & Rubrics

### 1. Files
- **`GET /api/v1/courses/:course_id/files`**: Lists files uploaded to a course.
  - *Parameters*: `course_id` (path), optional `search_term` (query).
  - *Usage*: Use to locate lecture slides, PDFs, syllabus files, etc.

### 2. Rubrics
- **`GET /api/v1/courses/:course_id/rubrics`**: Lists rubrics associated with a course.
  - *Parameters*: `course_id` (path).
  - *Usage*: Read to understand assessment criteria for assignments in the course.
