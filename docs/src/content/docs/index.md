---
title: "PgStack documentation"
description: "Control PostgreSQL access and track data changes with PgStack Access and Audit."
image: "/docs/images/brand/pgstack-logo.png"
sidebar:
  label: "PgStack documentation"
---

# PgStack documentation

PgStack (formerly Bemi) includes [Access](/docs/access) for temporary, recorded PostgreSQL access, and [Audit](/docs/audit) for row-level change history. The products can be used independently or together.

<iframe
  src="https://www.youtube-nocookie.com/embed/J0suI_KC8bA"
  title="PgStack demo"
  width="560"
  height="315"
  style="width: 100%; height: auto; aspect-ratio: 16 / 9; border: 0;"
  loading="lazy"
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
  referrerpolicy="strict-origin-when-cross-origin"
  allowfullscreen
></iframe>

## Access

PgStack Access records SQL queries executed by engineers and AI agents during temporary PostgreSQL sessions. The queries are available for review in [session events](/docs/access/sessions).

- [Overview](/docs/access)
- [Quickstart](/docs/access/quickstart)
- [Configuration](/docs/access/configuration)
- [Recorded sessions](/docs/access/sessions)
- [AI agents](/docs/access/ai-agents)

## Audit

PgStack Audit captures row-level inserts, updates, and deletes using PostgreSQL logical replication. Change history includes before-and-after values and optional application context. It can be queried from your application to build activity feeds with [ORM integrations](/docs/audit#supported-orms).

- [Overview](/docs/audit)
- [Quickstart](/docs/audit/quickstart)
- [Upstream PostgreSQL](/docs/audit/upstream-postgresql)
- [ORM integrations](/docs/audit#supported-orms)
- [Query change history](/docs/audit/query-change-history)

## Architecture overview

![Engineers and AI agents use Access for live SQL and Audit for row history. Both share a PgStack database separate from your existing PostgreSQL database.](/docs/images/architecture.svg)

Access records queries sent through the proxy. Audit captures changes to tracked tables even when applications write directly to PostgreSQL. PgStack stores session recordings and row history together in a serverless database for your project.

---

Setup requires a [PgStack account](https://pgstack.io/sign-up). For help connecting your database, [contact us](mailto:hi@pgstack.io).
