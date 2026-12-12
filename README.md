# BugTrail

BugTrail is a local incident timeline app. It records an incident's service, severity, status, short summary, and timestamped observations, actions, and decisions. Records stay in browser storage and can be exported or merged from a validated JSON backup.

## Run locally

Serve this directory from localhost or HTTPS and open it in a modern browser. `python -m http.server 8000` is enough for a local preview. No account or backend is required.

## Current scope

- Create and search incident records
- Track investigating, mitigating, and resolved states
- Add timestamped observations, actions, and decisions
- Export a single incident or a complete JSON backup
- Validate backup versions, timeline references, and duplicate IDs during import
- Merge imported records without silently replacing existing records
- Store data locally in the browser
- Reflect updates made in another tab

Run checks with `node --check app.js`, `node --check model.js`, and `node --test tests/*.test.js`.

## Data and deployment limits

BugTrail stores incident notes unencrypted in this browser profile. It has no accounts, shared team access, server backup, alerting, or service-level guarantee. Do not use this local app as a team's production incident system or store secrets in it. Browser storage can be cleared by the user or browser.

## Project status and roadmap

- Add reliable duration tracking and incident severity conventions
- Add an optional encrypted sync backend with explicit access controls and a threat model
- Add a printable timeline and structured post-incident report

This is an AI-assisted project under active development. Review and understand the code before presenting it as your work.

## License

No license has been selected yet. Ask the maintainer before redistributing or reusing this code.
