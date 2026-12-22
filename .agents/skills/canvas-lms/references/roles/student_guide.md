# Student Guide - Canvas LMS Skill

This guide outlines common tasks and workflows for **Students**. As a student, your actions are typically read-only for course structures, but include write actions for submitting assignments, replying to discussions, and managing personal settings.

---

## Key Workflows & Guidelines

### 1. View Courses, Modules, and Course Content
To browse the syllabus, download files, or check module progression:
- Use `GET /api/v1/courses` to find active course IDs.
- Use `GET /api/v1/courses/:course_id/modules` with `query_params: { "include[]": ["items"] }` to get the structured list of modules and inline items.
- Reference the detailed guide for Courses & Modules:
  - **See Details**: [courses_and_modules.md](../features/courses_and_modules.md)

### 2. View Assignments & Take Quizzes
To check upcoming tasks, deadlines, and take online quizzes:
- Retrieve assignments using `GET /api/v1/courses/:course_id/assignments` or `GET /api/v1/courses/:course_id/assignments/:id`.
- Check quizzes using `GET /api/v1/courses/:course_id/quizzes` or `GET /api/v1/courses/:course_id/quizzes/:id`.
- Reference the detailed guide for Assignments & Quizzes:
  - **See Details**: [assignments_and_quizzes.md](../features/assignments_and_quizzes.md)

### 3. Submit Assignments & Check Grades
To submit work and view grades or instructor feedback:
- Submit assignments using `POST /api/v1/courses/:course_id/assignments/:assignment_id/submissions`.
- **Retrieve Personal Grades**: Call `GET /api/v1/courses/:course_id/students/submissions` *without* passing `student_ids[]`. This automatically returns the grades and submissions for the calling student.
- Reference the detailed guide for Submissions & Grades:
  - **See Details**: [submissions_and_grades.md](../features/submissions_and_grades.md)

### 4. Communication & Collaborative Activities
To check announcements, join discussions, or message instructors/peers:
- Read class announcements using `GET /api/v1/announcements`.
- List discussions using `GET /api/v1/courses/:course_id/discussion_topics`, create a new topic using `POST /api/v1/courses/:course_id/discussion_topics`, or reply to an existing topic using `POST /api/v1/courses/:course_id/discussion_topics/:topic_id/entries`.
- Direct message people using `POST /api/v1/conversations` or `GET /api/v1/conversations`.
- Reference the detailed guide for Communication & Groups:
  - **See Details**: [communication_and_groups.md](../features/communication_and_groups.md)

### 5. Personal Planning & Settings
To manage your schedule, notification preferences, or planner:
- Use `GET /api/v1/calendar_events` to retrieve deadlines and class sessions.
- Use `GET /api/v1/planner/items` to retrieve upcoming planner items (assignments, quizzes, discussions, and calendar events).
- Reference the detailed guide for User Settings & Customizations:
  - **See Details**: [users_and_customizations.md](../features/users_and_customizations.md)
