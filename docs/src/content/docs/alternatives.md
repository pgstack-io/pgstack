---
title: "PgStack alternatives"
description: "Compare PgStack Access and Audit with PostgreSQL triggers, application tracking, CDC, and pgAudit."
image: "/docs/images/brand/pgstack-logo.png"
sidebar:
  label: "Alternatives"
---

# Alternatives

PgStack includes [Access](/docs/access) for temporary PostgreSQL sessions and SQL events, and [Audit](/docs/audit) for row-level change history. The products can be used independently or together.

Other approaches include:

- [PostgreSQL triggers](https://wiki.postgresql.org/wiki/Audit_trigger) that write changes to an audit table
- Application-level tracking, such as [paper_trail](https://github.com/paper-trail-gem/paper_trail) for Ruby and [django-simple-history](https://github.com/jazzband/django-simple-history) for Python
- Change Data Capture (CDC), such as [Debezium](https://debezium.io/documentation/reference/stable/connectors/postgresql.html), that streams changes from PostgreSQL's write-ahead log
- [pgAudit](https://www.pgaudit.org/) for session and object audit logging

## Feature comparison

| Feature | PgStack | Triggers | App tracking | CDC (Debezium) | pgAudit |
| --- | --- | --- | --- | --- | --- |
| Row change history | ✅ Audit | ✅ | ✅ Models | ✅ | ❌ |
| Changes outside the application | ✅ Audit | ✅ | ❌ | ✅ | ❌ |
| SQL query recording | ✅ Access | ❌ | ❌ | ❌ | ✅ |
| Application context | ✅ ORMs | ❌ Custom | ✅ | ❌ Custom | ❌ Session metadata |
| Temporary credentials | ✅ Access | ❌ | ❌ | ❌ | ❌ |
| Separate managed storage | ✅ | ❌ | ❌ | ❌ Requires pipeline | ❌ Log storage |
| No runtime performance impact | ✅ Background CDC | ❌ Trigger writes | ❌ Callback writes | ✅ Background CDC | ❌ Statement logging |
| Easy-to-use UI | ✅ | ❌ | ❌ | ❌ | ❌ |
