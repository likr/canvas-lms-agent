# Submissions & Grades Reference - Canvas LMS

This reference guide covers submitting work, grading student submissions, sending feedback, and viewing Gradebook structures.

---

## Role-Based Grading Behaviors

> [!IMPORTANT]
> The Canvas API logic for grades and submissions depends heavily on the calling user's enrollment role (Student vs. Teacher/TA). Follow these guidelines to avoid permission errors (403/404).

### 1. Retrieving Submissions & Grades (`GET /api/v1/courses/:course_id/students/submissions`)
This endpoint retrieves a list of student submissions for a given course.
- **For Students**:
  - **Usage**: Omit the `student_ids[]` parameter in `query_params`.
  - **Behavior**: Canvas returns only the calling student's own submissions and grades.
- **For Teachers / TAs / Administrators**:
  - **Usage**: You **MUST** specify `student_ids[]` in `query_params`. Pass `"student_ids[]": ["all"]` to retrieve submissions for all students in the course, or pass a specific student's ID (e.g., `"student_ids[]": ["123"]`).
  - **Behavior**: Retrieves the grade roster. Note the `user_id` field in the response list to identify each student.

### 2. Modifying Grades or Comments (`PUT /api/v1/courses/:course_id/assignments/:assignment_id/submissions/:user_id`)
- **Usage**: Call `call_canvas_api_put` with `course_id`, `assignment_id`, and `user_id` (the student's user ID) in `path`.
- **Behavior**: Updates the grade and/or adds a text comment.
- > [!WARNING]
  > Never pass the teacher's own user ID as the `user_id` parameter here. Canvas will reject it with a 404 or 403 error. Always resolve the student's Canvas user ID dynamically (e.g., from `GET /api/v1/courses/:course_id/students/submissions` or `GET /api/v1/courses/:course_id/users`) first.

---

## Endpoint Reference

### 1. Submitting Work (Student)
- **`POST /api/v1/courses/:course_id/assignments/:assignment_id/submissions`**: Submits an assignment.
  - *Parameters*: `course_id`, `assignment_id` (path); nested `submission` object (`submission_type`, e.g. `online_text_entry`, `online_url`, `online_upload`; plus `body` or `url`) in `body_params`.

### 2. Reviewing Work (Teacher/TA)
- **`GET /api/v1/courses/:course_id/assignments/:assignment_id/submissions/:user_id`**: Retrieves details of a single student's submission.
  - *Parameters*: `course_id`, `assignment_id`, `user_id` (Student ID) (path); optional `include[]` (e.g., `submission_comments`) (query).
  - *Usage*: Use this to read text submissions, check attachments, or retrieve the history of submission comments.

### 3. Grading & Feedback (Teacher/TA)
- **`PUT /api/v1/courses/:course_id/assignments/:assignment_id/submissions/:user_id`**: Sets a grade or adds a textual feedback comment.
  - *Parameters*: `course_id`, `assignment_id`, `user_id` (Student ID) (path); nested `submission` and/or `comment` objects in `body_params`.
  - *Example (`call_canvas_api_put`)*:
    ```json
    {
      "path": "/api/v1/courses/12345/assignments/678/submissions/9012",
      "body_params": {
        "submission": {
          "posted_grade": "95"
        },
        "comment": {
          "text_comment": "Well structured solution."
        }
      }
    }
    ```

### 4. Gradebook Customization (Teacher/TA)
- **`GET /api/v1/courses/:course_id/custom_gradebook_columns`**: Lists custom columns in the course gradebook.
  - *Parameters*: `course_id` (path).
- **`POST /api/v1/courses/:course_id/custom_gradebook_columns`**: Creates a custom column.
  - *Parameters*: `course_id` (path); nested `column` object (`title`, optional `teacher_notes`, `hidden`, `position`, `read_only`) in `body_params`.
- **`PUT /api/v1/courses/:course_id/custom_gradebook_columns/:id/data/:user_id`**: Enters custom column data for a specific student.
  - *Parameters*: `course_id`, `id` (Column ID), `user_id` (Student ID) (path); nested `column_data` object (`content`) in `body_params`.
