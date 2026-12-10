# 6. Paywall and Stripe

As the business, I want free users to see what they are missing and pay for it in one step.

Plans: Free (3 reports a month), Pro $10 a month (20), Max $30 a month (50, plus story 10).

- [x] Free users see blurred sections with true counts and one upgrade button
- [x] Locked content is absent from everything sent to a user whose plan doesn't include it
- [x] Pro users are offered Max at the end of a full report and when they run out
- [x] Checkout returns to the same report, which unlocks without a manual reload
- [x] Pro to Max changes the existing subscription, so nobody pays for both
- [x] The webhook sets the plan from the price actually paid, never from the browser
- [x] The webhook rejects unsigned requests and ignores repeats
- [x] Cancelling returns the user to Free; every plan's count resets monthly
- [x] Paying users can manage billing
