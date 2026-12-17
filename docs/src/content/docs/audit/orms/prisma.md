---
title: PgStack Audit Prisma Integration - Automate Context-Aware Audit Trails with PostgreSQL
sidebar_label: Prisma
hide_title: true
description: Learn how PgStack Audit integrates with Prisma and PostgreSQL to automatically track database changes, providing audit trails for your applications. Learn how to install and use the PgStack Audit Prisma package for data tracking.
image: '/docs/images/brand/pgstack-logo.png'
keywords: [PgStack Audit, Prisma, PostgreSQL, database auditing, data tracking, context-aware audit, application context, database actions, database prisma activity]
sidebar:
  label: Prisma
---

# Prisma

[View the integration on GitHub](https://github.com/pgstack-io/pgstack-prisma)

[PgStack Audit](https://pgstack.io/) plugs into [Prisma](https://github.com/prisma/prisma) and PostgreSQL to track database changes automatically. It supports audit trails with application context and historical queries in your application.

This package passes application-specific context with database changes through the Prisma integration. Context can include the 'where' (API endpoint, worker, etc.), 'who' (user, cron job, etc.), and 'how' behind a change.


## Prerequisites

- PostgreSQL 14+
- Prisma

## Installation

1. Install the NPM package

```sh
npm install @pgstack/prisma
```

2. Generate a Prisma migration file to add lightweight [PostgreSQL triggers](https://www.postgresql.org/docs/current/plpgsql-trigger.html) for passing application context with all data changes into PostgreSQL replication log

```sh
npx @pgstack/prisma migration:create
```

3. Run the Prisma migration

```sh
npx prisma migrate dev
```

## Usage

Enable the new [Prisma driver adapters](https://www.prisma.io/docs/orm/overview/databases/database-drivers) to use a native [PostgreSQL client](https://github.com/brianc/node-postgres) for Node.js by adding the following:

```prisma title="prisma/schema.prisma"
generator client {
  previewFeatures = ["driverAdapters"]
  ...
}
```

Enable PostgreSQL adapter for your Prisma client by using `withPgStackExtension`:

```ts title="src/prisma.ts"
import { PrismaPg, withPgStackExtension } from "@pgstack/prisma";
import { PrismaClient } from '@prisma/client';

const adapter = PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = withPgStackExtension(new PrismaClient({ adapter }));
```

Now you can specify custom application context that will be automatically passed with all data changes by following the code examples below.

Application context:

* Is bound to the current asynchronous runtime execution context, for example, an HTTP request.
* Is used only with `INSERT`, `UPDATE`, `DELETE` SQL queries performed via Prisma. Otherwise, it is a no-op.
* Is passed directly into PG [Write-Ahead Log](https://www.postgresql.org/docs/current/wal-intro.html) with data changes without affecting the structure of the database and SQL queries.

### Express.js

Add the `pgstackMiddleware` [Express.js](https://expressjs.com/) middleware to pass application context with all underlying data changes made within an HTTP request:

```ts title="src/index.ts"
import { pgstackMiddleware } from "@pgstack/prisma";
import express, { Request } from "express";

const app = express();

app.use(
  pgstackMiddleware((req: Request) => ({
    // Customizable context
    userId: req.user?.id,
    endpoint: req.url,
    params: req.body,
  }))
);
```

### Apollo Server

If you use [Apollo Server](https://www.apollographql.com/docs/apollo-server), it's possible use the `PgStackApolloServerPlugin` to pass application context with all underlying data changes made within a GraphQL request:

```ts title="src/apollo-server.ts"
import { PgStackApolloServerPlugin } from "@pgstack/prisma";
import { ApolloServer } from "@apollo/server";

new ApolloServer({
  plugins: [
    PgStackApolloServerPlugin(({ request, contextValue }: any) => ({
      // Customizable context
      userId: contextValue.userId,
      operationName: request.operationName,
      variables: request.variables,
      endpoint: request.http.headers.get('origin'),
    })),
  ],
});
```

### Next.js

With [Next.js](https://github.com/vercel/next.js) API Routes, it is possible to use the `setPgStackContext` function to set application context in a handler function:

```ts title="pages/api/endpoint.ts"
import { setPgStackContext } from "@pgstack/prisma";
import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Customizable context
  setPgStackContext({ url: req.url, userToken: req.cookies['user-token'] });

  // ...
}
```

Alternatively, you can use our Express.js-compatible `pgstackMiddleware` middleware with [next-connect](https://github.com/hoangvvo/next-connect):

```ts title="pages/api/endpoint.ts"
import { pgstackMiddleware } from "@pgstack/prisma";
import { createRouter, expressWrapper } from "next-connect";
import type { NextApiRequest, NextApiResponse } from "next";

const router = createRouter<NextApiRequest, NextApiResponse>();

router.use(
  // Customizable context
  pgstackMiddleware((req) => ({ url: req.url, userToken: req.cookies['user-token'] }))
).get((req, res) => {
  // ...
})

export default router.handler({
  onError: (err, req, res) => { res.status(500).end(err.message) },
});
```

Note that Next.js middlewares are not supported because they cannot be executed with the Node.js Runtime, see [this discussion](https://github.com/vercel/next.js/discussions/34179).

### T3 Stack

With the [T3 Stack](https://create.t3.gg/), you can use the `pgstackTRPCMiddleware` that sets the PgStack Audit context in the tRPC context for all API calls:

```ts title="src/server/api/trpc.ts"
import { pgstackTRPCMiddleware } from "@pgstack/prisma";

// Create a context middleware for tRPC to set the application context
const pgstackMiddleware = pgstackTRPCMiddleware(t, ({ ctx }) => ({
  userId: ctx.session?.user?.id,
}));

// Use the context middleware in your tRPC procedures
export const publicProcedure = t.procedure.use(pgstackMiddleware);
```

Once it's done, make sure to update your tRPC procedures to perform database changes in the same async context.
For example, instead of returning a Promise for a Prisma query directly, execute it the mutation function first and then return the Promise with the manually constructed result:

```ts title="src/server/api/routers/post.ts"
create: publicProcedure
  .input(z.object({ name: z.string().min(1) }))
  .mutation(async ({ ctx, input }) => {
    // ❌ The Prisma query will be executed in a separate async context, losing the application context
    return ctx.db.post.create({ data: { name: input.name }});

    // ✅ Await for the Prisma query, while it has access to the application context and then use the result
    const post = await ctx.db.post.create({ data: { name: input.name } });
    return { id: post.id };
  }),
```

### Inline context

It is also possible to manually set or merge context by using the `setPgStackContext` and `mergePgStackContext` functions:

```ts title="src/my-worker.ts"
import { setPgStackContext } from "@pgstack/prisma";

const MyWorker = () => {
  setPgStackContext({ worker: 'MyWorker', stage: 'calculate' })
  // ...

  mergePgStackContext({ stage: 'store' })
  // ...
}
```

## Configuration

### SQL query tracking

You can automatically inject the original SQL query that performed data changes into the application context using `injectSqlInContext`.
This can be useful for troubleshooting purposes:

```ts title="src/prisma.ts"
import { PrismaPg, withPgStackExtension } from "@pgstack/prisma";
import { PrismaClient } from '@prisma/client';

const adapter = PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = withPgStackExtension(
  new PrismaClient({ adapter }),
  { injectSqlInContext: true },
);
```

### Allowlist models

If you want to enable context passing only for specific models, you can specify an `includeModels` list:

```ts title="src/prisma.ts"
import { PrismaPg, withPgStackExtension } from "@pgstack/prisma";
import { PrismaClient } from '@prisma/client';

const adapter = PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = withPgStackExtension(
  new PrismaClient({ adapter }),
  { includeModels: ['User', 'Comment'] },
);
```

### SSL

If your database uses a self-signed SSL certificate and you want to enforce using it, you can modify your [Connection URL](https://www.prisma.io/docs/orm/overview/databases/postgresql#connection-url) to include the following arguments:

```
postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=verify-full&sslrootcert=./prod-ca-2021.crt
```

The `sslrootcert` argument can be a relative or an absolute path pointing to your self-signed SSL certificate.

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

Connect to the PgStack Audit PostgreSQL destination database to query change data from your application.

To query the read-only historical data, add a new Prisma schema

```prisma title="prisma/pgstack.prisma"
datasource db {
  provider = "postgresql"
  url      = "postgresql://[USERNAME]:[PASSWORD]@[DESTINATION_HOST]:5432/[DESTINATION_DATABASE]"
}

generator client {
  provider = "prisma-client-js"
  output   = "./generated/pgstack"
}

model Change {
  id          String   @id
  primaryKey  String   @map("primary_key")
  before      Json
  after       Json
  context     Json
  database    String
  schema      String
  table       String
  operation   String
  committedAt DateTime @map("committed_at")
  createdAt   DateTime @map("created_at")

  @@map("changes")
}
```

Generate Prisma client:

```sh
npx prisma generate --schema prisma/pgstack.prisma
```

Initialize a new Prisma client connected to the destination database:

```tsx title="src/pgstackPrisma.ts"
import { PrismaClient } from '../prisma/generated/pgstack'

const pgstackPrisma = new PrismaClient()
```

Query changes from the destination database:

```tsx
const changes = await pgstackPrisma.change.findMany({
  where: { table: "todo", context: { path: ['userId'], equals: 1 } },
  orderBy: { committedAt: "desc" },
  take: 1,
});
```

Or by using a raw SQL query:

```tsx

const changes = await pgstackPrisma.$queryRaw`
  SELECT * FROM "changes"
  WHERE "table" = 'todo' AND "context" @> '{"userId": 1}'
  ORDER BY "committed_at" DESC
  LIMIT 1
`;
```

## License

Distributed under the terms of the [LGPL-3.0](https://github.com/pgstack-io/pgstack-prisma/blob/main/LICENSE).
If you need to modify and distribute the code, please release it to contribute back to the open-source community.
