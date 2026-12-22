# Users & Customizations Reference - Canvas LMS

This reference guide covers searching user profiles, scheduling appointments, managing personal notification preferences, and adjusting feature flags.

---

## Users

### 1. Roster Search
- **`GET /api/v1/courses/:course_id/users`**: Lists users enrolled in a course or section.
  - *Parameters*: `course_id` (path); optional `search_term`, `enrollment_type[]` (e.g., `student`, `teacher`) (query).
  - *Usage*: Essential for teachers to look up a student's Canvas `user_id` when grading or commenting on submissions.

---

## Enrollments

Enrollments link users (students, teachers, TAs) to courses or sections.

### 1. Manage Enrollments
- **`POST /api/v1/courses/:course_id/enrollments`**: Enrolls a user in a course.

  > [!IMPORTANT]
  > **Nested `body_params` Requirement**
  > Structure the arguments as a nested `enrollment` object inside `body_params` when invoking `call_canvas_api_post`. Passing flat keys like `enrollment[user_id]` will trigger a `400 No parameters given` error.
  > ```json
  > {
  >   "path": "/api/v1/courses/12345/enrollments",
  >   "body_params": {
  >     "enrollment": {
  >       "user_id": "55118",
  >       "type": "StudentEnrollment",
  >       "enrollment_state": "active"
  >     }
  >   }
  > }
  > ```

### 2. SIS ID / Email Registration Shortcut
If you only have a student's email address or SIS ID and cannot look up their numeric Canvas user ID (due to API permission constraints), you can resolve and register them directly by prepending `sis_user_id:` to the identifier in `user_id`:
```json
{
  "path": "/api/v1/courses/12345/enrollments",
  "body_params": {
    "enrollment": {
      "user_id": "sis_user_id:student_email@example.com",
      "type": "StudentEnrollment",
      "enrollment_state": "active"
    }
  }
}
```

---

## Appointments (Appointment Groups)

Appointment groups allow instructors to create time slots that students can sign up for (e.g., office hours).

### 1. View Appointment Slots
- **`GET /api/v1/appointment_groups`**: Lists available appointment groups.
  - *Parameters*: optional `scope` (e.g., `reservable`, `manageable`) (query).
- **`GET /api/v1/appointment_groups/:id`**: Retrieves details of a specific appointment group including reserved slots.
  - *Parameters*: `id` (path).

### 2. Manage Appointments (Teacher Only)
- **`POST /api/v1/appointment_groups`**: Creates a new group of appointment slots.
  - *Parameters*: nested `appointment_group` object in `body_params` containing `title`, `description`, `context_codes[]` (e.g., `["course_123"]`), and `new_appointments` (time slot pairs).

---

## Feature Flags

Feature flags enable or disable Canvas features at the course, account, or user level.

- **`GET /api/v1/courses/:course_id/features`**: Lists all features available in a course (also available under `/api/v1/accounts/:account_id/features` and `/api/v1/users/:user_id/features`).
- **`GET /api/v1/courses/:course_id/features/flags/:feature`**: Retrieves the state of a feature flag (also supported under `accounts/:account_id` and `users/:user_id`).
- **`PUT /api/v1/courses/:course_id/features/flags/:feature`**: Sets a feature flag state (also supported under `accounts/:account_id` and `users/:user_id`).
  - *Parameters*: `course_id`, `feature` (path); `state` (e.g., `on`, `off`, `allowed`) (body).
- **`DELETE /api/v1/courses/:course_id/features/flags/:feature`**: Resets a feature flag to its default state (also supported under `accounts/:account_id` and `users/:user_id`).

---

## Notification Preferences

Configures how and when Canvas sends notifications (e.g., immediately, daily, weekly, never) for channels like email or SMS.

- **`GET /api/v1/users/:user_id/communication_channels/:communication_channel_id/notification_preferences`**: Lists notification categories and current preferences.
  - *Parameters*: `user_id`, `communication_channel_id` (path).
- **`PUT /api/v1/users/self/communication_channels/:communication_channel_id/notification_preferences/:notification`**: Modifies the preference for a specific notification category.
  - *Parameters*: `communication_channel_id`, `notification` (path); nested `notification_preference` object (`frequency`: `immediately`, `daily`, `weekly`, or `never`) in `body_params`.
