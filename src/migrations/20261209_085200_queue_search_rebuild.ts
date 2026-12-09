import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Fills the search index (D-120) on a database that already has content: queues one "rebuild the
// search index" job, which deploy/run-jobs.sh runs within 5 minutes (as it runs scheduled publishing).
// The job, not this migration, reads the content, with the running site's code and schema (see
// src/lib/search/rebuild-task.ts). Plain SQL, against the jobs table as it is at this point, so it
// still works on a fresh database after later migrations change Payload's tables. Its own migration,
// because Postgres cannot use an enum value in the transaction that added it.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    INSERT INTO "payload_jobs" ("input", "task_slug", "queue", "total_tried", "has_error", "processing")
    VALUES ('{}'::jsonb, 'rebuildSearchIndex', 'default', 0, false, false);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DELETE FROM "payload_jobs" WHERE "task_slug" = 'rebuildSearchIndex' AND "completed_at" IS NULL;`)
}
