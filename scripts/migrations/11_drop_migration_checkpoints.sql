-- `_migration_checkpoints` was bookkeeping for the one-time data migration
-- into this database. Nothing reads or writes it anymore.
-- Idempotent. Apply with `bun run migrate:schema`.

DROP TABLE IF EXISTS _migration_checkpoints;
