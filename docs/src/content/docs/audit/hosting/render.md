---
title: PgStack Audit and Render Integration - Audit Trail and Data Tracking
sidebar_label: Render
hide_title: true
description: Learn how to configure your Render database with PgStack Audit for real-time data tracking using Change Data Capture (CDC). Includes detailed setup instructions for connections and WAL levels.
keywords: [PgStack Audit, Render, PostgreSQL, Change Data Capture, real-time data tracking, audit trail, WAL, logical replication]
image: '/docs/images/brand/pgstack-logo.png'
sidebar:
  label: Render
---

# Render

## WAL level

Submit a Render support request, and they'll run a special runbook to set up PgStack Audit:

> In a few words, what can we help you with?

```
Configure database for PgStack Audit
```

> Describe the issue in more detail.

```
- Set "wal_level" to "logical"
- Add "REPLICATION" permission to the database user
- Create "pgstack" publication
```

## Connection

To connect a [Render](https://render.com/) database, specify your database credentials that can be found on the Render dashboard:

* Use the full `Host` name that ends with `.render.com` from the External Database URL section

![](/docs/images/hosting/render/database-permissions.png)

*Note that you can't create new credentials with `REPLICATION` permissions in Render.*
