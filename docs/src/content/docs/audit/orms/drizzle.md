---
title: PgStack Audit Drizzle Integration - Automatic Database Change Tracking for PostgreSQL
sidebar_label: Drizzle
hide_title: true
description: Learn how PgStack Audit integrates with Drizzle and PostgreSQL to automatically track database changes. This guide covers the installation and use of PgStack Audit with Drizzle to enable context-aware audit trails in your application.
image: '/docs/images/brand/pgstack-logo.png'
keywords: [PgStack Audit, Drizzle integration, Drizzle ORM, PostgreSQL change tracking, database auditing, application context, audit trails, Drizzle PostgreSQL, database change monitoring]
sidebar:
  label: Drizzle
---

# Drizzle

[View the integration on GitHub](https://github.com/pgstack-io/pgstack-drizzle)

[PgStack Audit](https://pgstack.io/) plugs into [Drizzle](https://github.com/drizzle-team/drizzle-orm) and PostgreSQL to track database changes automatically. It supports audit trails with application context and historical queries in your application.

This package passes application-specific context with database changes through the Drizzle integration. Context can include the 'where' (API endpoint, worker, etc.), 'who' (user, cron job, etc.), and 'how' behind a change.


## Prerequisites

- PostgreSQL 14+
- Drizzle

## Installation

1. Install the NPM package

```sh
npm install @pgstack/drizzle
```

2. Generate a Drizzle migration file and populate it to add lightweight [PostgreSQL triggers](https://www.postgresql.org/docs/current/plpgsql-trigger.html) for passing application context with all data changes into PostgreSQL replication log

```sh
npx drizzle-kit generate --custom --name=pgstack
[✓] Your SQL migration file ➜ drizzle/0001_pgstack.sql 🚀

npx @pgstack/drizzle migration:generate --path drizzle/0001_pgstack.sql
```

3. Run pending Drizzle migrations

```sh
npx drizzle-kit migrate
```

## Usage

Wrap your Drizzle instance by using `withPgStack`:

```ts title="src/index.ts"
import { withPgStack } from "@pgstack/drizzle";
import { drizzle } from 'drizzle-orm/node-postgres';

const db = withPgStack(drizzle(process.env.DATABASE_URL!));
```

Now you can specify custom application context that will be automatically passed with all data changes by following the code examples below.

Application context:

* Is bound to the current asynchronous runtime execution context, for example, an HTTP request.
* Is used only with `INSERT`, `UPDATE`, `DELETE` SQL queries performed via Drizzle. Otherwise, it is a no-op.
* Is passed directly into PG [Write-Ahead Log](https://www.postgresql.org/docs/current/wal-intro.html) with data changes without affecting the structure of the database and SQL queries.

### Express.js

Add the `pgstackExpressMiddleware` [Express](https://expressjs.com/) middleware to pass application context with all underlying data changes within an HTTP request:

```ts title="src/index.ts"
import { pgstackExpressMiddleware } from "@pgstack/drizzle";
import express, { Request } from "express";

const app = express();

// This is where you set any information that should be stored as context with all data changes
app.use(
  pgstackExpressMiddleware((req: Request) => ({
    endpoint: req.url,
    params: req.body,
    userId: req.user?.id,
  }))
);
```

### Inline context

It is also possible to manually set or override context by using the `pgstackContext` function:

```ts title="src/lambda-function.ts"
import { setPgStackContext } from "@pgstack/drizzle";

export const handler = async (event) => {
  setPgStackContext({
    gqlField: `${event.typeName}.${event.fieldName}`,
    gqlArguments: event.arguments,
    origin: event.request.headers.origin,
  })

  // Your db operations here
}
```

### tRPC

You can also use the `pgstackTRPCMiddleware` to automatically pass application context within [tRPC](https://github.com/trpc/trpc) procedures:

```ts title="src/trpc.ts"
import { pgstackTRPCMiddleware } from "@pgstack/drizzle";
import { initTRPC } from '@trpc/server';

const t = initTRPC.context<MyContext>().create();

// Create a context middleware for tRPC to set the application context
const pgstackMiddleware = pgstackTRPCMiddleware(({ ctx }) => ({
  userId: ctx.session?.user?.id,
}));

// Use the context middleware in your tRPC procedures
export const publicProcedure = t.procedure.use(pgstackMiddleware);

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

Distributed under the terms of the [LGPL-3.0](https://github.com/pgstack-io/pgstack-drizzle/blob/main/LICENSE).
If you need to modify and distribute the code, please release it to contribute back to the open-source community.
