---
title: PgStack Audit MikroORM Integration - Automatic Database Change Tracking for PostgreSQL
sidebar_label: MikroORM
hide_title: true
description: Learn how PgStack Audit integrates with MikroORM and PostgreSQL to automatically track database changes. This guide covers the installation and use of PgStack Audit with MikroORM to enable context-aware audit trails in your application.
image: '/docs/images/brand/pgstack-logo.png'
keywords: [PgStack Audit, MikroORM integration, PostgreSQL change tracking, database auditing, application context, audit trails, MikroORM PostgreSQL, database change monitoring]
sidebar:
  label: MikroORM
---

# MikroORM

[View the integration on GitHub](https://github.com/pgstack-io/pgstack-mikro-orm)

[PgStack Audit](https://pgstack.io/) plugs into [MikroORM](https://github.com/mikro-orm/mikro-orm) and PostgreSQL to track database changes automatically. It supports audit trails with application context and historical queries in your application.

This package passes application-specific context with database changes through the MikroORM integration. Context can include the 'where' (API endpoint, worker, etc.), 'who' (user, cron job, etc.), and 'how' behind a change.


## Prerequisites

- PostgreSQL 14+
- MikroORM

## Installation

1. Install the NPM package

```sh
npm install @pgstack/mikro-orm
```

2. Generate a MikroORM migration file to add lightweight [PostgreSQL triggers](https://www.postgresql.org/docs/current/plpgsql-trigger.html) for passing application context with all data changes into PostgreSQL replication log

```sh
npx @pgstack/mikro-orm migration:create --path src/migrations
```

3. Run pending MikroORM migrations

```sh
npx mikro-orm-esm migration:up
```

## Usage

### Express.js

Add the `setContext` [Express](https://expressjs.com/) middleware to pass application context with all underlying data changes within an HTTP request:

```ts title="src/index.ts"
import { setContext } from "@pgstack/mikro-orm";
import express, { Request } from "express";

const app = express();

// This is where you set any information that should be stored as context with all data changes
app.use(
  setContext((req: Request) => ({
    endpoint: req.url,
    params: req.body,
    userId: req.user?.id,
  }))
);
```

Application context:

* Is bound to the current asynchronous runtime execution context, for example, an HTTP request.
* Is used only with `INSERT`, `UPDATE`, `DELETE` SQL queries performed via MikroORM. Otherwise, it is a no-op.
* Is passed directly into PG [Write-Ahead Log](https://www.postgresql.org/docs/current/wal-intro.html) with data changes without affecting the structure of the database and SQL queries.

### Inline context

It is also possible to manually set or override context by using the `pgstackContext` function:

```ts title="src/lambda-function.ts"
import { pgstackContext } from "@pgstack/mikro-orm";

export const handler = async (event) => {
  const orm = await MikroORM.init(config);

  pgstackContext({
    gqlField: `${event.typeName}.${event.fieldName}`,
    gqlArguments: event.arguments,
    origin: event.request.headers.origin,
  })

  // ...
}
```

## Data change tracking

Connect your PostgreSQL database to PgStack Audit using the [quickstart](/docs/audit/quickstart). Configure logical replication using the guide for your [hosting platform](/docs/audit/upstream-postgresql#wal-level).

With the integration installed, make a change through your application and check the project's Audit view. The change should include the application context supplied by your integration. Changes made outside the integrated application are still captured, but do not receive that application's context.

Use the PgStack database connection details from your project settings to [query changes](/docs/audit/query-change-history) with SQL or your ORM. Replace `[USERNAME]`, `[HOSTNAME]`, and `[DATABASE]` with those details:

```bash
psql postgres://[USERNAME]@[HOSTNAME]:5432/[DATABASE] -c \
  'SELECT "primary_key", "table", "operation", "before", "after", "context", "committed_at" FROM changes;'
```

Example output:

```text
 primary_key | table | operation |                       before                       |                       after                         |                        context                                                            |      committed_at
-------------+-------+-----------+----------------------------------------------------+-----------------------------------------------------+-------------------------------------------------------------------------------------------+------------------------
 26          | todo  | CREATE    | {}                                                 | {"id": 26, "task": "Sleep", "is_completed": false}  | {"user_id": 187234, "endpoint": "/todo", "method": "POST", "SQL": "INSERT INTO ..."}      | 2023-12-11 17:09:09+00
 27          | todo  | CREATE    | {}                                                 | {"id": 27, "task": "Eat", "is_completed": false}    | {"user_id": 187234, "endpoint": "/todo", "method": "POST", "SQL": "INSERT INTO ..."}      | 2023-12-11 17:09:11+00
 28          | todo  | CREATE    | {}                                                 | {"id": 28, "task": "Repeat", "is_completed": false} | {"user_id": 187234, "endpoint": "/todo", "method": "POST", "SQL": "INSERT INTO ..."}      | 2023-12-11 17:09:13+00
 26          | todo  | UPDATE    | {"id": 26, "task": "Sleep", "is_completed": false} | {"id": 26, "task": "Sleep", "is_completed": true}   | {"user_id": 187234, "endpoint": "/todo/complete", "method": "PUT", "SQL": "UPDATE ..."}   | 2023-12-11 17:09:15+00
 27          | todo  | DELETE    | {"id": 27, "task": "Eat", "is_completed": false}   | {}                                                  | {"user_id": 187234, "endpoint": "/todo/27", "method": "DELETE", "SQL": "DELETE FROM ..."} | 2023-12-11 17:09:18+00
```

## License

Distributed under the terms of the [LGPL-3.0](https://github.com/pgstack-io/pgstack-mikro-orm/blob/main/LICENSE).
If you need to modify and distribute the code, please release it to contribute back to the open-source community.
