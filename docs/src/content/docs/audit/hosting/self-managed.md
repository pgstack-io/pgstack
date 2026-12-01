---
title: PgStack Audit and Self-Managed Integration - Audit Trail and Data Tracking
sidebar_label: Self-Managed
hide_title: true
description: Learn how to configure your self-managed database with PgStack Audit for real-time data tracking using Change Data Capture (CDC). Includes detailed setup instructions for connections and WAL levels.
keywords: [PgStack Audit, Self-Managed, PostgreSQL, Change Data Capture, real-time data tracking, audit trail, WAL, logical replication]
image: '/docs/images/brand/pgstack-logo.png'
sidebar:
  label: Self-Managed
---

# Self-managed PostgreSQL

## WAL level

On PostgreSQL 19, `wal_level = replica` supports logical replication without a restart. On PostgreSQL 18 and earlier, if the WAL level is `replica`, run the following command to change it to `logical` and restart your database:

```sql
ALTER SYSTEM SET wal_level = logical;
```

If you have issues in other PostgreSQL hosting environments, please [contact us](mailto:hi@pgstack.io), and we will send you detailed instructions on how to set it up.

## Connection

You can specify the same regular database credentials you use to connect to PostgreSQL from your code.

## Read-only credentials

Alternatively, you can manually create read-only PostgreSQL database credentials to connect to the primary instance's WAL.
The commands below configure replication permissions. PgStack attempts to configure replica identity automatically when permitted. If the connection lacks the required permissions, run the replica identity commands below with a user that has them.

* `CREATE ROLE` creates a new read-only user for PgStack Audit to read database changes.
* `CREATE PUBLICATION` creates a "channel" that we'll subscribe to and track changes in real-time.

```sql
-- Create read-only user with REPLICATION permission
CREATE ROLE [username] WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE REPLICATION PASSWORD '[password]';
-- Grant SELECT access to tables for selective tracking
GRANT SELECT ON ALL TABLES IN SCHEMA public TO [username];
-- Grant SELECT access to new tables created in the future for selective tracking
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO [username];

-- Create "pgstack" PUBLICATION to enable logical replication
CREATE PUBLICATION pgstack FOR ALL TABLES;

-- Create a procedure to set REPLICA IDENTITY FULL for tables to track the "before" state on DB row changes
CREATE OR REPLACE PROCEDURE _pgstack_set_replica_identity() AS $$ DECLARE current_tablename TEXT;
BEGIN
  FOR current_tablename IN SELECT tablename FROM pg_tables LEFT JOIN pg_class ON relname = tablename WHERE schemaname = 'public' AND relkind != 'f' AND relreplident != 'f' LOOP
    EXECUTE format('ALTER TABLE %I REPLICA IDENTITY FULL', current_tablename);
  END LOOP;
END $$ LANGUAGE plpgsql;
-- Call the created procedure
CALL _pgstack_set_replica_identity();
-- Create a trigger function that calls the created procedure
CREATE OR REPLACE FUNCTION _pgstack_set_replica_identity_func() RETURNS event_trigger AS $$
BEGIN CALL _pgstack_set_replica_identity(); END $$ LANGUAGE plpgsql;
-- Create a trigger to set REPLICA IDENTITY FULL for all new created tables
CREATE EVENT TRIGGER _pgstack_set_replica_identity_trigger ON ddl_command_end WHEN TAG IN ('CREATE TABLE')
EXECUTE FUNCTION _pgstack_set_replica_identity_func();
```

## Read-only credentials with manually managed permissions for each table

Run the following queries if you want to isolate read access only to logical replication for certain tables and manage permissions manually
instead of using built-in selective tracking in the dashboard.

```sql
-- Create read-only user with REPLICATION permission
CREATE ROLE [username] WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE REPLICATION PASSWORD '[password]';

-- Create "pgstack" PUBLICATION to enable logical replication for selected tables
CREATE PUBLICATION pgstack FOR TABLE [table1], [table2];

-- Set REPLICA IDENTITY FULL for tables to track the "before" state on DB row changes
ALTER TABLE [table1] REPLICA IDENTITY FULL;
ALTER TABLE [table2] REPLICA IDENTITY FULL;
```

To enable data change tracking for a new table:

```sql
ALTER PUBLICATION pgstack ADD TABLE [table3];
ALTER TABLE [table3] REPLICA IDENTITY FULL;
```

To stop data change tracking for a table:

```sql
ALTER PUBLICATION pgstack DROP TABLE [table3];
ALTER TABLE [table3] REPLICA IDENTITY DEFAULT;
```
