---
title: PgStack Audit and Supabase Integration - Audit Trail and Data Tracking
sidebar_label: Supabase
hide_title: true
description: Learn how to configure your Supabase database with PgStack Audit for real-time data tracking using Change Data Capture (CDC). Includes detailed setup instructions for connections and WAL levels.
keywords: [PgStack Audit, Supabase, PostgreSQL, Change Data Capture, real-time data tracking, audit trail, WAL, logical replication]
image: '/docs/images/brand/pgstack-logo.png'
sidebar:
  label: Supabase
---

# Supabase

## WAL level

Supabase provisions PostgreSQL with the WAL level already set to `logical`. So, it is ready to be used.

## Connection

To connect a [Supabase](https://supabase.com/partners/integrations/bemi) database, you need to go to your Supabase project settings, untoggle "Use connection pooling",
and use these connection details on PgStack Audit to connect to the replication log.

![](/docs/images/hosting/supabase/database-permissions.png)

*Note that you can't create new credentials with `REPLICATION` permissions in Supabase, see [this discussion](https://github.com/orgs/supabase/discussions/9314).*
