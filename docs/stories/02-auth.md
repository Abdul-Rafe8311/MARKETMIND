# 2. Database and sign-in

As a seller, I want to sign in without a password so I can start in seconds.

- [ ] Migration creates all tables, RLS, the sign-up trigger and Realtime publication
- [ ] WHEN a user signs up, a free profile is created
- [ ] Google and email link both work; an expired link explains itself
- [ ] `/dashboard` and `/report/*` redirect signed-out users to `/login` and return them after
- [ ] A redirect target outside the site is ignored
- [ ] A user cannot read another user's rows, or change their own plan
