import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The site search's index (Step 10, D-120). Dated just before `20261124_103400_real_content`, the
// first data migration: data migrations write content through today's config, whose hooks now write
// this table, so on a fresh database it must exist first (the D-103 rule). On the live server Payload
// runs it anyway, as it runs every migration it has not recorded. `20261209_085200_queue_search_rebuild`
// fills it there.
//
// Besides Payload's columns: `search_vector`, a tsvector Postgres generates from the title (weight A),
// summary (B) and body (C) with the built-in English configuration, and a GIN index on it. No extension.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_search_index_kind" AS ENUM('instrument', 'tariff', 'licencee', 'news', 'notice', 'report', 'faq', 'tender', 'event', 'gallery', 'page');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'rebuildSearchIndex' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'rebuildSearchIndex' BEFORE 'schedulePublish';
  CREATE TABLE "search_index" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"kind" "enum_search_index_kind" NOT NULL,
  	"title" varchar NOT NULL,
  	"summary" varchar,
  	"date" varchar,
  	"path" varchar NOT NULL,
  	"body" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "search_index_id" integer;
  CREATE UNIQUE INDEX "search_index_key_idx" ON "search_index" USING btree ("key");
  CREATE INDEX "search_index_kind_idx" ON "search_index" USING btree ("kind");
  CREATE INDEX "search_index_updated_at_idx" ON "search_index" USING btree ("updated_at");
  CREATE INDEX "search_index_created_at_idx" ON "search_index" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_search_index_fk" FOREIGN KEY ("search_index_id") REFERENCES "public"."search_index"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_search_index_id_idx" ON "payload_locked_documents_rels" USING btree ("search_index_id");
  ALTER TABLE "search_index" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("summary", '')), 'B') ||
    setweight(to_tsvector('english', coalesce("body", '')), 'C')
  ) STORED;
  CREATE INDEX "search_index_search_vector_idx" ON "search_index" USING gin ("search_vector");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Queued rebuilds use the task name this removes from the enums.
  await db.execute(sql`
   DELETE FROM "payload_jobs_log" WHERE "task_slug" = 'rebuildSearchIndex';
  DELETE FROM "payload_jobs" WHERE "task_slug" = 'rebuildSearchIndex';
  ALTER TABLE "search_index" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "search_index" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_search_index_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'schedulePublish');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'schedulePublish');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payload_locked_documents_rels_search_index_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "search_index_id";
  DROP TYPE "public"."enum_search_index_kind";`)
}
