# In-app notifications

Authenticated students, employers and admins can list their own notifications at
`GET /api/v1/notifications`, optionally filtering by `status=read` or `unread`
and using `page` and `limit`. The API also provides `GET /unread-count`,
`GET /:id`, `PATCH /:id/read`, `PATCH /read-all` and `DELETE /:id` under the
same prefix. IDs belonging to another account return 404. Marking a notification
read again preserves its original read time.

Application submission creates an in-app notification for the student and the
job owner; withdrawal notifies the job owner; employer status transitions notify
the student. These records are written in the transaction for the source event.
Repeated status requests do not create another event. Notification data contains
the application ID and, where relevant, the new status; it excludes CV contents,
cover letters and employer notes. This implementation does not send emails or
push notifications and does not use the outbox.

Administrative verification, job moderation and reporting notifications must be
integrated when those workflows are implemented.
