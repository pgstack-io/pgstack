---
title: PgStack Audit SQLAlchemy Integration - Automate Context-Aware Audit Trails with PostgreSQL
sidebar_label: SQLAlchemy
hide_title: true
description: Learn how PgStack Audit integrates with SQLAlchemy and PostgreSQL to automatically track database changes, providing audit trails for your applications. Learn how to install and use the PgStack Audit SQLAlchemy Python package for data tracking.
image: '/docs/images/brand/pgstack-logo.png'
keywords: [PgStack Audit, SQLAlchemy, PostgreSQL, database auditing, data tracking, context-aware audit, application context, audit log, audit trail, data versioning]
sidebar:
  label: SQLAlchemy
---

# SQLAlchemy

[View the integration on GitHub](https://github.com/pgstack-io/pgstack-sqlalchemy)

[PgStack Audit](https://pgstack.io/) plugs into [SQLAlchemy](https://github.com/sqlalchemy/sqlalchemy) and PostgreSQL to track database changes automatically. It supports audit trails with application context and historical queries in your application.

This Python package passes application-specific context with database changes through the SQLAlchemy integration. Context can include the 'where' (API endpoint, worker, etc.), 'who' (user, cron job, etc.), and 'how' behind a change.


## Prerequisites

- PostgreSQL 14+
- SQLAlchemy

## Installation

1. Install the Python package

```sh
pip install pgstack-sqlalchemy
```

2. Generate an [Alembic](https://github.com/sqlalchemy/alembic) migration file to add lightweight [PostgreSQL triggers](https://www.postgresql.org/docs/current/plpgsql-trigger.html) for passing application context with all data changes into PostgreSQL replication log

```sh
alembic revision -m "Init PgStack"
```

And add the following code:

```py title="alembic/versions/a925526dcc3b_init_pgstack.py"
...

def upgrade() -> None:
    PgStack.migration_upgrade()

def downgrade() -> None:
    PgStack.migration_downgrade()
```

3. Run the Alembic migration

```sh
alembic upgrade head
```

## Usage

You can specify custom application context that will be automatically passed with all data changes:

```py
from pgstack_sqlalchemy import PgStack
from sqlalchemy import create_engine
engine = create_engine(DATABASE_URL)

PgStack.set_context({ "process": "MyWorker" })

with engine.connect() as connection:
    connection.execute("INSERT INTO ...")
    connection.execute("UPDATE ...")
```

Application context:

* Is bound to the current execution thread within an HTTP request.
* Is used only with `INSERT`, `UPDATE`, `DELETE` SQL queries performed via SQLAlchemy. Otherwise, it is a no-op.
* Is passed directly into PG [Write-Ahead Log](https://www.postgresql.org/docs/current/wal-intro.html) with data changes without affecting the structure of the database and SQL queries.

Application context will automatically include the original SQL query that performed data changes, which is generally useful for troubleshooting purposes.

### FastAPI

Add a middleware to your [FastAPI](https://github.com/tiangolo/fastapi) app to automatically pass application context with all tracked database changes made within an HTTP request:

```py
from pgstack_sqlalchemy import PgStackFastAPIMiddleware
from fastapi import FastAPI

app = FastAPI()

app.add_middleware(
    PgStackFastAPIMiddleware,
    set_context=lambda request : {
        "user_id": current_user(request),
        "endpoint": request.url.path,
        "method": request.method,
    }
)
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

Distributed under the terms of the [LGPL-3.0](https://github.com/pgstack-io/pgstack-sqlalchemy/blob/main/LICENSE).
If you need to modify and distribute the code, please release it to contribute back to the open-source community.
hide_title: true
