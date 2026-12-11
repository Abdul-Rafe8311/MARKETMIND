# 12. Admin access control

As the owner, I want only my account to open the admin panel, checked on the server, so nobody else can see or use it.

Covers AC-1, AC-7. INV-8.

- [ ] Migration `0006_admin.sql` adds `profiles.is_admin` (default false) and sets it for `abdul.rafe8311@gmail.com`
- [ ] `requireAdmin()` reads `is_admin` from the database and answers 404 for anyone else, including signed-out visitors
- [ ] The `/admin` layout calls it, so every admin page is gated; `noindex` on all of them
- [ ] Middleware answers 404 for `/admin` unless the signed-in user's profile says admin
- [ ] "Admin" link in the navbar and sidebar for admins only
- [ ] Tests: a non-admin and a signed-out visitor get 404; an admin passes
