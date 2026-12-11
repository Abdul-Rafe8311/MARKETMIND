# 12. Admin access control

As the owner, I want only my account to open the admin panel, checked on the server, so nobody else can see or use it.

Covers AC-1, AC-7. INV-8.

- [x] Migration `0006_admin.sql` adds `profiles.is_admin` (default false) and sets it for `abdul.rafe8311@gmail.com`
- [x] `requireAdmin()` reads `is_admin` from the database and answers 404 for anyone else, including signed-out visitors
- [x] The `/admin` layout calls it, so every admin page is gated; `noindex` on all of them
- [x] Middleware answers 404 for `/admin` unless the signed-in user's profile says admin
- [x] "Admin" link in the navbar and sidebar for admins only
- [x] Tests: a non-admin and a signed-out visitor get 404; an admin passes

## QA review

- Checked first: the service role key is imported only by `lib/supabase/admin.ts` (`server-only`); no client component or `NEXT_PUBLIC_` name touches it.
- A signed-out visitor, a normal user and a user whose flag was just removed all get 404. The flag is read fresh from the database on every check; the cached profile is used only to decide whether to draw the link.
- Middleware asks the database with the visitor's own token, so a made-up cookie finds no profile and gets the 404 page.
- Browsers can't write `is_admin` (select-only grant) and can't call `assert_admin`.
- Found: the seeded email match must ignore capitals. Fixed with `lower(u.email)`, and tested with a mixed-case address.
