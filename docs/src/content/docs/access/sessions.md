---
title: "Recorded sessions"
description: "Review recorded SQL queries and list, extend, or revoke PostgreSQL Access sessions."
image: "/docs/images/brand/pgstack-logo.png"
sidebar:
  label: "Recorded sessions"
---

# Recorded sessions

Access sessions record SQL queries executed through the PgStack proxy. Each session provides temporary credentials for a project's configured Access role. The returned connection URL can be used with a PostgreSQL client and must be kept private.

## Session events

The project's Access view in PgStack lists sessions and their events. Select a session to review its details and recorded SQL queries.

![Recorded PgStack Access session showing SQL queries and connection details](/docs/images/access/overview/recorded-session.png)

## List sessions

```sh
pgstack access list
```

The CLI lists your active sessions.

## Duration and extensions

Sessions last up to one hour. Specify a duration when starting a session:

```sh
pgstack access start --env production --duration 30m
```

Add time to an active session:

```sh
pgstack access extend <session-slug> --duration 15m
```

The default extension is 15 minutes. Extensions cannot leave more than one hour remaining. Expired or revoked sessions cannot be extended; start a new session when you need access again.

## Revoke a session

```sh
pgstack access revoke <session-slug> --reason "Investigation complete"
```

Revocation prevents further use of the session credentials. Existing connections close within one minute. Logging out of the CLI does not revoke sessions; revoke them explicitly when you finish early.
