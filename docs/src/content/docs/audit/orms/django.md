---
title: PgStack Audit Django Integration - Automate Context-Aware Audit Trails with PostgreSQL
sidebar_label: Django
hide_title: true
description: Learn how PgStack Audit integrates with Django and PostgreSQL to automatically track database changes, providing audit trails for your applications. Learn how to install and use the PgStack Audit Django Python package for data tracking.
image: '/docs/images/brand/pgstack-logo.png'
keywords: [PgStack Audit, Django, PostgreSQL, database auditing, data tracking, context-aware audit, application context, audit log, audit trail, data versioning]
sidebar:
  label: Django
---

# Django

[View the integration on GitHub](https://github.com/pgstack-io/pgstack-django)

[PgStack Audit](https://pgstack.io/) plugs into [Django](https://github.com/django/django) and PostgreSQL to track database changes automatically. It supports audit trails with application context and historical queries in your application.

This Python package passes application-specific context with database changes through the Django integration. Context can include the 'where' (API endpoint, worker, etc.), 'who' (user, cron job, etc.), and 'how' behind a change.


## Prerequisites

- PostgreSQL 14+
- Django

## Installation

1. Install the Python package

```sh
pip install pgstack-django
```

2. Add the PgStack app to your Django project's `INSTALLED_APPS`

```py title="settings.py"
INSTALLED_APPS = [
    # Your other apps
    'pgstack_django.PgStackConfig',
]
```

3. Run the migration add lightweight [PostgreSQL triggers](https://www.postgresql.org/docs/current/plpgsql-trigger.html) for passing application context with all data changes into PostgreSQL replication log

```sh
python manage.py migrate
```

## Usage

Add the PgStack Audit middleware to your Django project app and add the path to a custom `get_pgstack_context` function to automatically pass application context with all tracked database changes made within an HTTP request:

```py title="settings.py"
MIDDLEWARE = [
    # Your other middlewares
    'pgstack_django.PgStackMiddleware',
]

PGSTACK_CONTEXT_FUNCTION = 'your_project.utils.get_pgstack_context'
```

You can specify custom application context:

```py title="your_project/utils.py"

def get_pgstack_context(request):
    # Return any custom context dict
    return {
      'user_id': request.user.id,
      'method': request.method,
      'path': request.path,
    }
```

Application context:

* Is bound to the current execution thread within an HTTP request.
* Is used only with `INSERT`, `UPDATE`, `DELETE` SQL queries performed via Django. Otherwise, it is a no-op.
* Is passed directly into PG [Write-Ahead Log](https://www.postgresql.org/docs/current/wal-intro.html) with data changes without affecting the structure of the database and SQL queries.

Application context will automatically include the original SQL query that performed data changes, which is generally useful for troubleshooting purposes.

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

To query historical data, configure an additional [database connection](https://docs.djangoproject.com/en/5.1/topics/db/multi-db/):

```python title="django/todo_project/settings.py"
DATABASES = {
    'default': ...
    'pgstack': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': os.getenv('DESTINATION_DB_DATABASE'),
        'USER': os.getenv('DESTINATION_DB_USERNAME'),
        'PASSWORD': os.getenv('DESTINATION_DB_PASSWORD'),
        'HOST': os.getenv('DESTINATION_DB_HOST'),
        'PORT': os.getenv('DESTINATION_DB_PORT'),
    }
}

DATABASE_ROUTERS = ['pgstack_django.PgStackDatabaseRouter']
```

Use `PgStackRecordMixin` on tracked models or query the existing `changes` table with `PgStackChange`.

```python title="django/todos/models.py"
class Todo(PgStackRecordMixin, models.Model):
  ...
```

### Query changes
```python
from pgstack_django.models import PgStackChange

PgStackChange.objects.last()
# => <PgStackChange: PgStackChange object (cd9651ff-e378-41f7-add0-c4fdfa1575ae)>
#  id: "cd9651ff-e378-41f7-add0-c4fdfa1575ae",
#  committed_at: Tue, 25 Apr 2024 22:15:50.890000000 UTC +00:00,
#  table: "todos",
#  primary_key: "27",
#  operation: "UPDATE",
#  before: {"id"=>27, "task"=>"Walk", "is_completed"=>false}>
#  after: {"id"=>27, "task"=>"Run", "is_completed"=>true},
#  context:
#   {"SQL"=> "UPDATE \"public\".\"todos\" SET \"task\" = $1, \"is_completed\" = $2 WHERE \"public\".\"todos\".\"id\" = $3",
#    "user_id"=>1,
#    "api_endpoint"=>"/todos/complete"},
#  ...
```

### Diff changed values

```python
from pgstack_django.models import PgStackChange

PgStackChange.objects.last().diff()
# => { "task" => ["Walk", "Run"], "completed" => [false, true] }
```

### Query change by record

```
from todos.models import Todo

record = Todo.objects.get(pk=...)
record.pgstack_changes()
```

### Query by field

```python
from todos.models import Todo
from pgstack_django.models import PgStackChange

# Last change that impacted the "task" field
record.pgstack_changes(field_name='task').last()
PgStackChange.objects.field_changed(table='todos', primary_key='cd9651ff-e378-41f7-add0-c4fdfa1575ae', field_name='task').last()
```

### Filter by values

```python
# Query by the previous values
record.pgstack_changes().before({'task': 'Walk'})
record.pgstack_changes().before({'task': 'Walk', 'completed': false})
record.pgstack_changes().before_not({'task': 'Run'})

# Query by the new values
record.pgstack_changes().after('task': 'Run')
record.pgstack_changes().after('task': 'Run', 'completed': true)
record.pgstack_changes().after_not('task': 'Walk')

# Query by the context values
record.pgstack_changes().context({'user_id': 1})
record.pgstack_changes().context({'user_id': 1, 'api_endpoint': '/tasks/complete'})
record.pgstack_changes().context_not({'user_id': 123})

# Chain methods
record.pgstack_changes.before({'task': 'Walk'}).after({'task': 'Run'})
```

### Filter by operation

```python
record.pgstack_changes().created()
record.pgstack_changes().updated()
record.pgstack_changes().deleted()
```

### Sort changes

```python
record.pgstack_changes().asc()
record.pgstack_changes().desc()
```

### Build a custom query

```python
changes = PgStackChange.objects.
  .filter(table='todos', operation='UPDATE')
  .filter(context__contains={"user_id": 1})
  .order_by('-committed_at')
  [:10]
```

## License

Distributed under the terms of the [LGPL-3.0](https://github.com/pgstack-io/pgstack-django/blob/main/LICENSE).
If you need to modify and distribute the code, please release it to contribute back to the open-source community.
hide_title: true
