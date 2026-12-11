# 16. Admin audit log

As the owner, I want a record of every admin change, so I can see who changed what and why.

Covers AC-6.

- [ ] Table `admin_audit_log` (admin, target user, action, before, after, note, time), unreadable by browsers
- [ ] Each admin function writes its row in the same transaction as the change
- [ ] `/admin/audit` lists the last 50, newest first, with before and after
- [ ] Tests: a row per plan change, reset and credit change; none when the change is refused
