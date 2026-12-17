---
title: "PgStack changelog"
description: "Product releases and improvements for PgStack Access and PgStack Audit."
image: "/docs/images/brand/pgstack-logo.png"
sidebar:
  label: "Changelog"
---

# PgStack changelog

## 2026-12

* [PgStack](https://pgstack.io/)
  * Added [architecture diagrams](/docs#architecture-overview) for the platform, Access, and Audit.
  * Published new [documentation](/docs) for PgStack Access and PgStack Audit.
  * Sunset bemi.io, now [PgStack Audit](https://pgstack.io/?product=audit).
  * Added a [security overview](https://pgstack.io/security) and [contact form](https://pgstack.io/contact-us).

* [PgStack Access](https://pgstack.io/?product=access)
  * Published [AI Agents Shouldn't Have Permanent Database Credentials](https://pgstack.io/blog/ai-agent-postgres-access) blog post.

* PgStack packages
  * [PgStack Django](/docs/audit/orms/django): Added PgStack middleware and models for recording request context and querying audit history.
  * [PgStack Drizzle](/docs/audit/orms/drizzle): Added a PgStack wrapper for attaching application context to Drizzle writes.
  * [PgStack MikroORM](/docs/audit/orms/mikro-orm): Added PgStack context helpers and a migration generator for MikroORM.
  * [PgStack Prisma](/docs/audit/orms/prisma): Added PgStack context helpers for Prisma, Express, Apollo Server, and tRPC.
  * [PgStack Rails](/docs/audit/orms/rails): Added the PgStack gem for passing request context and querying record changes in Rails.
  * [PgStack SQLAlchemy](/docs/audit/orms/sqlalchemy): Added PgStack helpers for passing context from SQLAlchemy and FastAPI.
  * [PgStack Supabase JS](/docs/audit/orms/supabase-js): Added a PgStack helper for attaching application context to Supabase writes.
  * [PgStack TypeORM](/docs/audit/orms/typeorm): Added PgStack context helpers and a migration generator for TypeORM.

## 2026-11

* [PgStack](https://pgstack.io/)
  * Added database password rotation in project settings.
  * Published the [Access and Audit demo](https://www.youtube.com/watch?v=J0suI_KC8bA).

* [PgStack Access](https://pgstack.io/?product=access)
  * Added optional read-only sessions for engineers and AI agents.
  * Introduced [usage-based pricing](https://pgstack.io/pricing), with 1,000 free session events.
  * Added a session events view alongside Audit history.
  * Launched temporary, encrypted PostgreSQL sessions through the [open-source CLI](https://github.com/pgstack-io/pgstack).

* [PgStack Audit](https://pgstack.io/?product=audit)
  * Added usage alerts at 80% and 100% of prepaid data changes.
