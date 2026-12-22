# Assignments & Quizzes Reference - Canvas LMS

This reference guide covers operations related to creating, updating, and querying Assignments and Quizzes.

---

## Assignments

Assignments define due dates, grading schemes, and submission formats.

### 1. View Assignments
- **`GET /api/v1/courses/:course_id/assignments`**: Lists assignments in a course.
  - *Parameters*: `course_id` (path), `search_term` (optional query).
  - *Returns*: A list of Assignment objects containing `id`, `name`, `due_at`, `points_possible`, `submission_types`.
- **`GET /api/v1/courses/:course_id/assignments/:id`**: Retrieves details of a specific assignment.
  - *Parameters*: `course_id`, `id` (Assignment ID) (path).

### 2. Manage Assignments (Teacher Only)
- **`POST /api/v1/courses/:course_id/assignments`**: Creates a new assignment.
  - *Parameters*: `course_id` (path); `assignment[name]`, `assignment[points_possible]`, `assignment[due_at]`, `assignment[submission_types][]` (e.g., `online_text_entry`, `online_url`, `online_upload`, `none`), `assignment[published]` (boolean) (body).

  > [!IMPORTANT]
  > **Nested `body_params` Requirement**
  > When calling `call_canvas_api_post` or `call_canvas_api_put`, pass bracket-notated parameters (such as `assignment[name]`) as a nested object inside `body_params` to avoid `400 Bad Request` errors:
  > ```json
  > {
  >   "path": "/api/v1/courses/12345/assignments",
  >   "body_params": {
  >     "assignment": {
  >       "name": "Assignment Name",
  >       "points_possible": 100,
  >       "submission_types": ["online_text_entry"],
  >       "published": false
  >     }
  >   }
  > }
  > ```
- **`PUT /api/v1/courses/:course_id/assignments/:id`**: Updates an existing assignment.
  - *Parameters*: `course_id`, `id` (path); nested `assignment` object in `body_params`.
- **`DELETE /api/v1/courses/:course_id/assignments/:id`**: Deletes an assignment.
  - *Parameters*: `course_id`, `id` (path).

---

## Quizzes

Quizzes consist of online assessments, surveys, or exams.

### 1. View Quizzes
- **`GET /api/v1/courses/:course_id/quizzes`**: Lists classic quizzes in a course.
  - *Parameters*: `course_id` (path), `search_term` (optional query).
  - *Returns*: Quiz objects containing `id`, `title`, `quiz_type`, `due_at`, `allowed_attempts`.
- **`GET /api/v1/courses/:course_id/quizzes/:id`**: Retrieves details of a specific classic quiz.
  - *Parameters*: `course_id`, `id` (Quiz ID) (path).

### 2. Manage Quizzes (Teacher Only)
- **`POST /api/v1/courses/:course_id/quizzes`**: Creates a new classic quiz.
  - *Parameters*: `course_id` (path); nested `quiz` object in `body_params` (`title`, `description`, `quiz_type` e.g. `assignment` or `practice_quiz`, `published`).
- **`PUT /api/v1/courses/:course_id/quizzes/:id`**: Updates an existing classic quiz.
  - *Parameters*: `course_id`, `id` (path); nested `quiz` object in `body_params`.
- **`DELETE /api/v1/courses/:course_id/quizzes/:id`**: Deletes a classic quiz.
  - *Parameters*: `course_id`, `id` (path).

### 3. New Quizzes (LTI / Engine Based)
- **`GET /api/quiz/v1/courses/:course_id/quizzes`**: Lists New Quizzes in a course.
  - Canvas LMS provides a modern quiz engine ("New Quizzes") under the `/api/quiz/v1/...` prefix instead of `/api/v1/...`. Use `search_canvas_api` with `query: "quiz/v1"` to discover all available New Quizzes endpoints and their parameter schemas.
