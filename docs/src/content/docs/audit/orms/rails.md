---
title: PgStack Audit vs. PaperTrail, Audited, Logidze - Advanced Rails Audit Trails
sidebar_label: Ruby on Rails
hide_title: true
description: PgStack Audit tracks database changes in Ruby on Rails, with PaperTrail, Audited, and Logidze as alternative gems. Learn how PgStack Audit integrates with ActiveRecord and PostgreSQL to offer reliable, scalable audit trails with minimal performance impact.
image: '/docs/images/brand/pgstack-logo.png'
keywords: [PgStack Audit, PaperTrail, Audited, Logidze, Rails audit trails, ActiveRecord tracking, database change logging, Rails data auditing, Rails model changes tracking]
sidebar:
  label: Ruby on Rails
---

# Ruby on Rails

[View the integration on GitHub](https://github.com/pgstack-io/pgstack-rails)

[PgStack Audit](https://pgstack.io/) plugs into [Ruby on Rails](https://github.com/rails/rails) with Active Record and PostgreSQL to track database changes automatically. It supports audit trails with application context and historical queries in your application.

This Ruby gem passes application-specific context with database changes through the Ruby on Rails integration. Context can include the 'where' (API endpoint, worker, etc.), 'who' (user, cron job, etc.), and 'how' behind a change.


## Prerequisites

- PostgreSQL 14+
- Ruby on Rails

## Installation

1. Install the gem

```rb title="Gemfile"
gem 'pgstack-rails'
```

2. Generate a Rails migration file to add lightweight [PostgreSQL triggers](https://www.postgresql.org/docs/current/plpgsql-trigger.html) for passing application context with all data changes into PostgreSQL replication log

```sh
bin/rails g pgstack:migration
```

3. Run the rails migration

```sh
bin/rails db:migrate
```

## Usage

You can specify custom application context that will be automatically passed with all data changes.

```rb title="app/controllers/application_controller.rb"
class ApplicationController < ActionController::Base
  before_action :set_pgstack_context

  private

  def set_pgstack_context
    PgStack.set_context(
      user_id: current_user&.id,
      endpoint: "#{request.method} #{request.path}",
      method: "#{self.class}##{action_name}",
    )
  end
end
```

Application context:

* Is bound to the current Ruby thread. So it is isolated to a single HTTP request or background job.
* Is used only with `INSERT`, `UPDATE`, `DELETE` SQL queries performed via Active Record. Otherwise, it is a no-op.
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

To query historical data, configure an additional [database connection with Active Record](https://guides.rubyonrails.org/active_record_multiple_databases.html):

```yml title="config/database.yml"
production:
  primary:
    <<: *default
    # Your regular database settings go here
  pgstack:
    adapter: postgresql
    encoding: unicode
    pool: <%= ENV["RAILS_MAX_THREADS"] || 5 %>
    host: <%= ENV["DESTINATION_DB_HOST"] %>
    port: <%= ENV["DESTINATION_DB_PORT"] %>
    database: <%= ENV["DESTINATION_DB_DATABASE"] %>
    username: <%= ENV["DESTINATION_DB_USERNAME"] %>
    password: <%= ENV["DESTINATION_DB_PASSWORD"] %>
    migrations_paths: db/pgstack_migrate
```

Create a new model that connects to the destination database:

```rb title="app/models/pgstack_record.rb"
# frozen_string_literal: true

class PgstackRecord < ApplicationRecord
  self.abstract_class = true
  connects_to database: { writing: :pgstack, reading: :pgstack }
end
```

Create a new `PgstackChange` model to access all data changes:

```rb title="app/models/pgstack_change.rb"
# frozen_string_literal: true

class PgstackChange < PgstackRecord
  include PgStack::ChangeQueryHelpers
  self.table_name = 'changes'
end
```

Add a helper module to the tracked models or your main `ApplicationRecord` and set `pgstack_change_class`:

```rb title="app/models/application_record.rb"
class ApplicationRecord < ActiveRecord::Base
  include PgStack::RecordQueryHelpers
  pgstack_change_class 'PgstackChange'
  # ...
end
```

### Query changes

```rb
PgstackChange.take
# => #<PgstackChange:0x000000012f7fab40
#  id: "fe85c5e2-489c-4172-83dd-b58f25edb412",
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

```rb
PgstackChange.take.diff
# => { "task" => ["Walk", "Run"], "completed" => [false, true] }
```

### Query change by record

```
record = Todo.find(...)
record.pgstack_changes.limit(10)
```

### Filter by values

```rb
# Query by the previous values
record.pgstack_changes.before(task: 'Walk')
record.pgstack_changes.before(task: 'Walk', completed: false)
record.pgstack_changes.before_not(task: 'Run')

# Query by the new values
record.pgstack_changes.after(task: 'Run')
record.pgstack_changes.after(task: 'Run', completed: true)
record.pgstack_changes.after_not(task: 'Walk')

# Query by the context values
record.pgstack_changes.context(user_id: 1)
record.pgstack_changes.context(user_id: 1, api_endpoint: '/tasks/complete')
record.pgstack_changes.context_not(user_id: 123)

# Chain methods
record.pgstack_changes.before(task: 'Walk').after(task: 'Run')
```

### Filter by operation

```rb
record.pgstack_changes.created
record.pgstack_changes.updated
record.pgstack_changes.deleted
```

### Sort changes

```rb
record.pgstack_changes.asc
record.pgstack_changes.desc
```

### Build a custom query

```rb
changes = PgstackChange.
  where(table: 'todos', operation: 'UPDATE').
  where('context @> ?', { user_id: 1 }.to_json).
  order(committed_at: :desc).
  limit(10)
```

## Alternative gems

| Feature | [PgStack](https://github.com/pgstack-io/pgstack-rails) | [PaperTrail](https://github.com/paper-trail-gem/paper_trail) | [Audited](https://github.com/collectiveidea/audited) | [Logidze](https://github.com/palkan/logidze) |
| --- | --- | --- | --- | --- |
| Change capture | CDC | Callbacks | Callbacks | Triggers |
| Open-source gem | ✅ | ✅ | ✅ | ✅ |
| Captures record deletions | ✅ | ✅ | ✅ | ❌ |
| Captures direct SQL changes | ✅ | ❌ | ❌ | ✅ |
| Independently scalable storage | ✅ Separate database | ❌ Versions table | ❌ Audits table | ❌ Row JSONB |
| No performance impact | ✅ Background CDC | ❌ Callback writes | ❌ Callback writes | ❌ Trigger writes |
| Easy-to-use UI | ✅ | ❌ | ❌ | ❌ |

For the broader tradeoffs between application libraries, triggers, and logical replication, see [Alternatives](/docs/alternatives).

## License

Distributed under the terms of the [LGPL-3.0](https://github.com/pgstack-io/pgstack-rails/blob/main/LICENSE).
If you need to modify and distribute the code, please release it to contribute back to the open-source community.
