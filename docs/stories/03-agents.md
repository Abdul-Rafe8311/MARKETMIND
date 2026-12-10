# 3. Agents and pipeline

As a seller, I want agents to research my product so I don't have to.

- [ ] Four agents, each with Zod input and output
- [ ] `POST /api/research` returns a report id within 2 seconds; 401 signed out, 400 bad input, 402 no credits
- [ ] Two simultaneous requests cannot spend one credit twice
- [ ] Marketplaces are searched in parallel, each with a time limit (story 9)
- [ ] Each agent's status and finding are saved as it happens
- [ ] IF one source fails, the report still finishes and says what was missing
- [ ] IF the report fails, the credit comes back once
- [ ] Repeating a search within 7 days makes no paid calls
- [ ] A product link works as well as a name
- [ ] Quotes not present in the source are dropped
