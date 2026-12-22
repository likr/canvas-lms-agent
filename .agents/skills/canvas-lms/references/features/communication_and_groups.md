# Communication & Groups Reference - Canvas LMS

This reference guide covers course announcements, discussion boards, inbox conversations (direct messages), student groups, and collaborations.

---

## Announcements & Discussions

Announcements are technically Discussion Topics that are flagged to display in the announcements section.

### 1. View Announcements & Discussions
- **`GET /api/v1/announcements`**: Retrieves a list of active announcements across specified courses.
  - *Parameters*: `query_params: { "context_codes[]": ["course_12345"] }` (pass `course_XXXX` where `XXXX` is the course ID).
- **`GET /api/v1/courses/:course_id/discussion_topics`**: Lists all discussion topics in a course.
  - *Parameters*: `course_id` (path).

### 2. Manage Announcements & Discussions
- **`POST /api/v1/courses/:course_id/discussion_topics`**: Creates a new discussion topic or announcement.
  - *Parameters*: `course_id` (path); `title`, `message` (HTML body), `discussion_type` (e.g., `side_comment`, `threaded`), `is_announcement` (set to `true` to create an Announcement instead of a regular Discussion Topic) (body).
- **`POST /api/v1/courses/:course_id/discussion_topics/:topic_id/entries`**: Posts a new entry (reply) to an existing discussion topic.
  - *Parameters*: `course_id`, `topic_id` (path); `message` (HTML body) (body).

---

## Conversations (Inbox Messaging)

Conversations represent direct messages sent between users inside Canvas.

### 1. Read Messages
- **`GET /api/v1/conversations`**: Lists conversations in the user's Inbox.
  - *Parameters*: `scope` (e.g., `unread`, `starred`, `archived`), `filter[]` (optional query).
- **`GET /api/v1/conversations/:id`**: Retrieves full details of a specific conversation thread including all messages.
  - *Parameters*: `id` (Conversation ID) (path).

### 2. Send Messages
- **`POST /api/v1/conversations`**: Sends a message to one or more recipients.
  - *Parameters*: `recipients[]` (array of recipient user IDs), `body` (message content), `subject` (optional subject line), `group_conversation` (boolean) (body).
  - *Usage*: Use to communicate directly with students (teachers) or ask instructors questions (students).

---

## Groups & Collaborations

Groups allow students to work together on assignments, share files, and hold private discussions.

### 1. Groups & Categories
- **`GET /api/v1/courses/:course_id/group_categories`**: Lists categories for groups (e.g., "Project 1 Groups").
  - *Parameters*: `course_id` (path).
- **`POST /api/v1/courses/:course_id/group_categories`**: Creates a new group category.
  - *Parameters*: `course_id` (path); `name` (body).
- **`GET /api/v1/courses/:course_id/groups`**: Lists groups within a course.
  - *Parameters*: `course_id` (path).
- **`POST /api/v1/group_categories/:group_category_id/groups`**: Creates a group inside a specific group category (preferred for course project groups).
  - *Parameters*: `group_category_id` (path); `name`, optional `description`, `is_public`, `join_level` (body).
- **`POST /api/v1/groups`**: Creates a standalone group outside a group category.
  - *Parameters*: `name`, optional `description`, `is_public`, `join_level` (body).

### 2. Collaborations
- **`GET /api/v1/courses/:course_id/collaborations`**: Lists active collaborations (Google Docs, Office 365 docs, etc.) associated with a course.
  - *Parameters*: `course_id` (path).
