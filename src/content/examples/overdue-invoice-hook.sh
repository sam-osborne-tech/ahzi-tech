#!/bin/bash
# Refuses a reminder for an invoice that is in dispute.
refuse() { echo "$1 No reminder is sent." >&2; exit 2; }

command=$(jq -er .tool_input.command) || refuse "The command cannot be read."
[[ $command == *remind* ]] || exit 0

cd "$(dirname "$0")/../.." || refuse "The project cannot be found."
invoices=$(grep -oE '[A-Z]+-[0-9]+' <<< "$command" | sort -u)
[ -n "$invoices" ] || refuse "There is no invoice number."

for invoice in $invoices; do
  record=$(./billing show "$invoice") || refuse "$invoice cannot be read."
  grep -q 'dispute: open' <<< "$record" && refuse "$invoice is in dispute."
done
exit 0
