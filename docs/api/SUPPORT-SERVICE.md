# Support Service Specification — Macra Food

## Module: `src/services/api/supportService.js`

| Method | Endpoint | HTTP | Description |
| :--- | :--- | :--- | :--- |
| `getFAQs()` | `/support/faqs` | `GET` | Retrieves categorized knowledgebase FAQs |
| `createTicket(payload)` | `/support/tickets` | `POST` | Creates customer support inquiry |
| `getTicketStatus(id)` | `/support/tickets/:id` | `GET` | Checks resolution status of open dispute |
