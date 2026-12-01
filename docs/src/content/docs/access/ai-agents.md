---
title: "Access for AI agents"
description: "Record and review SQL queries from AI coding agents using temporary PostgreSQL sessions."
image: "/docs/images/brand/pgstack-logo.png"
sidebar:
  label: "AI agents"
---

# Access for AI agents

PgStack Access records SQL queries executed by an AI coding agent through a temporary PostgreSQL connection. The session's queries can be reviewed in the project's Access view.

The [upstream PostgreSQL user](/docs/access/configuration#read-only-upstream-user) determines the database permissions available to the agent. Sessions can have a short duration and use [read-only mode](/docs/access/configuration#read-only-sessions) when the task does not require writes.

<iframe
  src="https://www.youtube-nocookie.com/embed/fbjBJ-E9Vm0"
  title="PgStack Access &amp; AI agent"
  width="560"
  height="315"
  style="width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;"
  loading="lazy"
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
  referrerpolicy="strict-origin-when-cross-origin"
  allowfullscreen
></iframe>

## Start a session

Sign in interactively with `pgstack auth login`, then start a session for the agent:

```sh
pgstack access start --env production --duration 15m --read-only --reason "ENG-142 Investigate delayed orders" --json
```

The JSON result includes the session's `connectionUrl` and slug. Keep the URL private and use it only for the intended task. The flag does not grant the agent any additional database permissions.

## Example agent instructions

Adapt this prompt for your project and configured role:

```text
Use PgStack Access whenever you connect to the project database.
Start a 15-minute read-only session with --env production and a reason
summarizing this investigation. Use --json and connect using the returned
connectionUrl. Keep the URL private; do not include it in commits,
shared logs, or your final response. Query only the data needed for the task.
Revoke the returned session slug when finished. If access expires,
request a new session rather than using permanent database credentials.
```

## Events and revocation

Review the recorded queries in the project's Access view. Revoke the session when the agent finishes:

```sh
pgstack access revoke <session-slug> --reason "Agent investigation complete"
```

Revocation closes existing connections within one minute.
