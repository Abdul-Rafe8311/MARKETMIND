# 11. Save credits

As the owner, I want building and testing to cost nothing, so the free tiers last through judging.

- [x] `MOCK_MODE=true` answers every outside call from `/fixtures`, and is ignored on the live site
- [x] Fixtures come from one real "posture corrector" report
- [x] A test runs all four agents on fixtures and proves nothing goes over the network
- [x] Real responses are cached in Supabase for 7 days
- [x] At most 10 Amazon products and 20 reviews per report
- [x] Groq calls wait and retry when rate limited
- [x] Three real reports are saved as samples on the landing page (story 7)
