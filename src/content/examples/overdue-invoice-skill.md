---
name: overdue-invoice
description: Send one reminder for an invoice that is 30 days or more past due.
---

1. Read the invoice with `./billing show <invoice>`.
2. If it is in dispute or on a payment plan, stop and say which.
3. If a reminder went out in the last 14 days, stop and say when.
4. Write the reminder to `drafts/<invoice>.txt`: the invoice number, the
   amount, the due date, how to pay and who to ask. Every fact comes from
   the invoice. If one is missing, stop and ask for it.
5. Send it with `./billing remind <invoice> drafts/<invoice>.txt`.
6. Read the invoice again. If it does not show the reminder, say so.
