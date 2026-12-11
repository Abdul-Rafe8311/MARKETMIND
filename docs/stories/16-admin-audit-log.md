# 16. Admin audit log

As the owner, I want a record of every admin change, so I can see who changed what and why.

Covers AC-6.

- [x] Table `admin_audit_log` (admin, target user, action, before, after, note, time), unreadable by browsers
- [x] Each admin function writes its row in the same transaction as the change
- [x] `/admin/audit` lists the last 50, newest first, with before and after
- [x] Tests: a row per plan change, reset and credit change; none when the change is refused

## QA notes

- Browsers can't read the table or the `admin_audit` function (service role only); tested.
- The page sits under the admin layout, so non-admins get a 404; actions that write rows re-check admin in the database.
- Refused changes leave no row (tested for a non-admin and for an invalid amount).
- Rows with the same timestamp have no guaranteed order; harmless for a log read by people.
