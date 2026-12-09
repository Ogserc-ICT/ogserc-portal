import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Reads the text of the PDFs uploaded before text extraction (D-122): queues one "Read the text of
// uploaded PDFs" job, which deploy/run-jobs.sh runs within 5 minutes. The job reads each file with
// the running site's code and storage settings, and re-indexes the items that use it. Plain SQL,
// for the same reasons as `20261209_085200_queue_search_rebuild` (D-120).

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    INSERT INTO "payload_jobs" ("input", "task_slug", "queue", "total_tried", "has_error", "processing")
    VALUES ('{}'::jsonb, 'extractFileText', 'default', 0, false, false);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DELETE FROM "payload_jobs" WHERE "task_slug" = 'extractFileText' AND "completed_at" IS NULL;`)
}
