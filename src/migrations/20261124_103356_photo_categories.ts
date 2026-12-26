import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Photo categories, and the category a gallery or a news story's photos show under (D-154). Dated
// before 20261124_103400_real_content, the first data migration that writes news: data migrations
// write through today's config, so on a fresh database these columns must exist first (the D-103
// rule). The live server runs it anyway, as it runs every migration it has not recorded. The newest
// snapshot (20261226_142350_constraint_names.json) includes it.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_photo_categories_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__photo_categories_v_version_status" AS ENUM('draft', 'published');
  ALTER TYPE "public"."enum_audit_log_target_type" ADD VALUE 'photo-categories' BEFORE 'site-settings';
  CREATE TABLE "photo_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"order" numeric DEFAULT 100,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_photo_categories_status" DEFAULT 'draft'
  );
  CREATE TABLE "_photo_categories_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_order" numeric DEFAULT 100,
  	"version_slug" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__photo_categories_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  ALTER TABLE "news" ADD COLUMN "photo_category_id" integer;
  ALTER TABLE "_news_v" ADD COLUMN "version_photo_category_id" integer;
  ALTER TABLE "galleries" ADD COLUMN "category_id" integer;
  ALTER TABLE "_galleries_v" ADD COLUMN "version_category_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "photo_categories_id" integer;
  ALTER TABLE "_photo_categories_v" ADD CONSTRAINT "_photo_categories_v_parent_id_photo_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."photo_categories"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "photo_categories_slug_idx" ON "photo_categories" USING btree ("slug");
  CREATE INDEX "photo_categories_updated_at_idx" ON "photo_categories" USING btree ("updated_at");
  CREATE INDEX "photo_categories_created_at_idx" ON "photo_categories" USING btree ("created_at");
  CREATE INDEX "photo_categories__status_idx" ON "photo_categories" USING btree ("_status");
  CREATE INDEX "_photo_categories_v_parent_idx" ON "_photo_categories_v" USING btree ("parent_id");
  CREATE INDEX "_photo_categories_v_version_version_slug_idx" ON "_photo_categories_v" USING btree ("version_slug");
  CREATE INDEX "_photo_categories_v_version_version_updated_at_idx" ON "_photo_categories_v" USING btree ("version_updated_at");
  CREATE INDEX "_photo_categories_v_version_version_created_at_idx" ON "_photo_categories_v" USING btree ("version_created_at");
  CREATE INDEX "_photo_categories_v_version_version__status_idx" ON "_photo_categories_v" USING btree ("version__status");
  CREATE INDEX "_photo_categories_v_created_at_idx" ON "_photo_categories_v" USING btree ("created_at");
  CREATE INDEX "_photo_categories_v_updated_at_idx" ON "_photo_categories_v" USING btree ("updated_at");
  CREATE INDEX "_photo_categories_v_latest_idx" ON "_photo_categories_v" USING btree ("latest");
  CREATE INDEX "_photo_categories_v_autosave_idx" ON "_photo_categories_v" USING btree ("autosave");
  ALTER TABLE "news" ADD CONSTRAINT "news_photo_category_id_photo_categories_id_fk" FOREIGN KEY ("photo_category_id") REFERENCES "public"."photo_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_news_v" ADD CONSTRAINT "_news_v_version_photo_category_id_photo_categories_id_fk" FOREIGN KEY ("version_photo_category_id") REFERENCES "public"."photo_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "galleries" ADD CONSTRAINT "galleries_category_id_photo_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."photo_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_galleries_v" ADD CONSTRAINT "_galleries_v_version_category_id_photo_categories_id_fk" FOREIGN KEY ("version_category_id") REFERENCES "public"."photo_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_photo_categories_fk" FOREIGN KEY ("photo_categories_id") REFERENCES "public"."photo_categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "news_photo_category_idx" ON "news" USING btree ("photo_category_id");
  CREATE INDEX "_news_v_version_version_photo_category_idx" ON "_news_v" USING btree ("version_photo_category_id");
  CREATE INDEX "galleries_category_idx" ON "galleries" USING btree ("category_id");
  CREATE INDEX "_galleries_v_version_version_category_idx" ON "_galleries_v" USING btree ("version_category_id");
  CREATE INDEX "payload_locked_documents_rels_photo_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("photo_categories_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "photo_categories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_photo_categories_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "photo_categories" CASCADE;
  DROP TABLE "_photo_categories_v" CASCADE;
  ALTER TABLE "news" DROP CONSTRAINT "news_photo_category_id_photo_categories_id_fk";
  ALTER TABLE "_news_v" DROP CONSTRAINT "_news_v_version_photo_category_id_photo_categories_id_fk";
  ALTER TABLE "galleries" DROP CONSTRAINT "galleries_category_id_photo_categories_id_fk";
  ALTER TABLE "_galleries_v" DROP CONSTRAINT "_galleries_v_version_category_id_photo_categories_id_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_photo_categories_fk";
  ALTER TABLE "audit_log" ALTER COLUMN "target_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_audit_log_target_type";
  CREATE TYPE "public"."enum_audit_log_target_type" AS ENUM('user', 'media', 'document-files', 'documents', 'news', 'events', 'announcements', 'tenders', 'reports', 'faqs', 'licence-categories', 'licencees', 'customer-categories', 'tariff-schedules', 'pages', 'galleries', 'site-settings', 'about-ogserc', 'e2e-drafts');
  ALTER TABLE "audit_log" ALTER COLUMN "target_type" SET DATA TYPE "public"."enum_audit_log_target_type" USING "target_type"::"public"."enum_audit_log_target_type";
  DROP INDEX "news_photo_category_idx";
  DROP INDEX "_news_v_version_version_photo_category_idx";
  DROP INDEX "galleries_category_idx";
  DROP INDEX "_galleries_v_version_version_category_idx";
  DROP INDEX "payload_locked_documents_rels_photo_categories_id_idx";
  ALTER TABLE "news" DROP COLUMN "photo_category_id";
  ALTER TABLE "_news_v" DROP COLUMN "version_photo_category_id";
  ALTER TABLE "galleries" DROP COLUMN "category_id";
  ALTER TABLE "_galleries_v" DROP COLUMN "version_category_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "photo_categories_id";
  DROP TYPE "public"."enum_photo_categories_status";
  DROP TYPE "public"."enum__photo_categories_v_version_status";`)
}
