import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The text of uploaded PDFs for the site search (Step 10 slice 4, D-122): each document file's text
// status and text. Dated just before `20261124_103400_real_content`, before every data migration that
// uploads document files through today's config (the D-103 rule), as `20261124_103352_search_index`
// is. On the live server Payload runs it anyway. `20261209_160000_queue_file_text` reads the files
// uploaded before it.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_document_files_text_status" AS ENUM('text', 'scanned', 'unreadable', 'not-pdf');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'extractFileText' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'extractFileText' BEFORE 'schedulePublish';
  ALTER TABLE "document_files" ADD COLUMN "text_status" "enum_document_files_text_status";
  ALTER TABLE "document_files" ADD COLUMN "search_text" varchar;
  CREATE INDEX "document_files_text_status_idx" ON "document_files" USING btree ("text_status");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Queued text jobs use the task name this removes from the enums.
  await db.execute(sql`
   DELETE FROM "payload_jobs_log" WHERE "task_slug" = 'extractFileText';
  DELETE FROM "payload_jobs" WHERE "task_slug" = 'extractFileText';
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'rebuildSearchIndex', 'schedulePublish');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'rebuildSearchIndex', 'schedulePublish');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "document_files_text_status_idx";
  ALTER TABLE "document_files" DROP COLUMN "text_status";
  ALTER TABLE "document_files" DROP COLUMN "search_text";
  DROP TYPE "public"."enum_document_files_text_status";`)
}
