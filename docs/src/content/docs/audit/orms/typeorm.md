---
title: PgStack Audit TypeORM Integration - Automatic Database Change Tracking for PostgreSQL
sidebar_label: TypeORM
hide_title: true
description: Learn how PgStack Audit integrates with TypeORM and PostgreSQL to automatically track database changes. This guide covers the installation and use of PgStack Audit with TypeORM to enable context-aware audit trails in your application.
image: '/docs/images/brand/pgstack-logo.png'
keywords: [PgStack Audit, TypeORM integration, PostgreSQL change tracking, database auditing, application context, audit trails, TypeORM PostgreSQL, database change monitoring]
sidebar:
  label: TypeORM
---

# TypeORM

[View the integration on GitHub](https://github.com/pgstack-io/pgstack-typeorm)

[PgStack Audit](https://pgstack.io/) plugs into [TypeORM](https://github.com/typeorm/typeorm) and PostgreSQL to track database changes automatically. It supports audit trails with application context and historical queries in your application.

This package passes application-specific context with database changes through the TypeORM integration. Context can include the 'where' (API endpoint, worker, etc.), 'who' (user, cron job, etc.), and 'how' behind a change.


## Prerequisites

- PostgreSQL 14+
- TypeORM

## Installation

1. Install the NPM package

```sh
npm install @pgstack/typeorm
```

2. Generate a TypeORM migration file to add lightweight [PostgreSQL triggers](https://www.postgresql.org/docs/current/plpgsql-trigger.html) for passing application context with all data changes into PostgreSQL replication log

```sh
npx @pgstack/typeorm migration:create ./path-to-migrations-dir
```

3. Run pending TypeORM migrations

```sh
npx typeorm migration:run
```

## Usage

### Express.js

Add an [Express](https://expressjs.com/) middleware to pass application context with all underlying data changes within an HTTP request:

```ts title="src/index.ts"
import { setContext } from "@pgstack/typeorm";
import express, { Request } from "express";
import { AppDataSource } from "./data-source";

const app = express();

// This is where you set any information that should be stored as context with all data changes
app.use(
  setContext(AppDataSource, (req: Request) => ({
    endpoint: req.url,
    params: req.body,
    userId: req.user?.id,
  }))
);

AppDataSource.initialize() // initialize TypeORM connection as normal
```

Application context:

* Is bound to the current asynchronous runtime execution context, for example, an HTTP request.
* Is used only with `INSERT`, `UPDATE`, `DELETE` SQL queries performed via TypeORM. Otherwise, it is a no-op.
* Is passed directly into PG [Write-Ahead Log](https://www.postgresql.org/docs/current/wal-intro.html) with data changes without affecting the structure of the database and SQL queries.

### Inline context

It is also possible to manually set or override context by using the `pgstackContext` function:

```ts title="src/my-worker.ts"
import { pgstackContext } from "@pgstack/typeorm";

const MyWorker = () => {
  pgstackContext({ worker: 'MyWorker', stage: 'calculate' })
  // ...

  pgstackContext({ worker: 'MyWorker', stage: 'store' })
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

## Data change querying

Connect to the PgStack Audit PostgreSQL database to query change data from your application.

To query the read-only historical data, add the PgStack Audit destination database to TypeORM using [multiple data source](https://typeorm.io/multiple-data-sources#using-multiple-data-sources). Configuration setting are found directly on the [PgStack Audit dashboard](https://pgstack.io/log-in):

```ts title="src/data-source.ts"
import { DataSource } from "typeorm";
import { Change } from "@pgstack/typeorm";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: "localhost",
  port: 3306,
  username: "root",
  password: "admin",
  database: "db1",
  entities: [__dirname + "/entity/*{.js,.ts}"],
  synchronize: true,
});

export const PgStackDataSource = new DataSource({
  type: "postgres",
  name: "pgstackRead",
  host: "us-west-1-prod-destination-pool.ctbxbtz4ojdc.us-west-1.rds.amazonaws.com",
  port: 5432,
  username: "u_9adb30103a55",
  password: "password",
  database: "db_9adb30103a55",
  synchronize: false,
  logging: true,
  entities: [Change],
  migrations: [],
  ssl: { rejectUnauthorized: false },
});
```

Initialize `PgStackDataSource` the same place you would your main AppDataSource

```ts title="src/index.ts"
PgStackDataSource.initialize()
  .then(() => {
    console.log("Connected to PgStack Audit");
  })
  .catch((error) => {
    console.log(error);
  });
```

Querying Changes:

```ts
import { Change } from "@pgstack/typeorm";
import { PgStackDataSource } from "./index";

const changeRepository = PgStackDataSource.getRepository(Change);

const [changes, changesCount] = await changeRepository.findAndCount();
console.log("All changes: ", changes);
console.log("changes count: ", changesCount);
```

## License

Distributed under the terms of the [LGPL-3.0](https://github.com/pgstack-io/pgstack-typeorm/blob/main/LICENSE).
If you need to modify and distribute the code, please release it to contribute back to the open-source community.
