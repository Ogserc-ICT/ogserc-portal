import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_licence_categories_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__licence_categories_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_licencees_authorisations_kind" AS ENUM('licence', 'permit', 'registration');
  CREATE TYPE "public"."enum_licencees_authorisations_issued_by" AS ENUM('ogserc', 'nerc');
  CREATE TYPE "public"."enum_licencees_authorisations_status" AS ENUM('current', 'suspended', 'expired', 'revoked');
  CREATE TYPE "public"."enum__licencees_v_version_authorisations_kind" AS ENUM('licence', 'permit', 'registration');
  CREATE TYPE "public"."enum__licencees_v_version_authorisations_issued_by" AS ENUM('ogserc', 'nerc');
  CREATE TYPE "public"."enum__licencees_v_version_authorisations_status" AS ENUM('current', 'suspended', 'expired', 'revoked');
  ALTER TYPE "public"."enum_audit_log_target_type" ADD VALUE 'licence-categories' BEFORE 'licencees';
  CREATE TABLE "licence_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"order" numeric DEFAULT 100,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_licence_categories_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_licence_categories_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_order" numeric DEFAULT 100,
  	"version_slug" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__licence_categories_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "licencees_authorisations" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_licencees_authorisations_kind" DEFAULT 'licence',
  	"number" varchar,
  	"category_id" integer,
  	"issued_by" "enum_licencees_authorisations_issued_by" DEFAULT 'ogserc',
  	"issue_date" timestamp(3) with time zone,
  	"expiry_date" timestamp(3) with time zone,
  	"status" "enum_licencees_authorisations_status" DEFAULT 'current',
  	"number_key" varchar
  );
  
  CREATE TABLE "licencees_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"documents_id" integer
  );
  
  CREATE TABLE "_licencees_v_version_authorisations" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum__licencees_v_version_authorisations_kind" DEFAULT 'licence',
  	"number" varchar,
  	"category_id" integer,
  	"issued_by" "enum__licencees_v_version_authorisations_issued_by" DEFAULT 'ogserc',
  	"issue_date" timestamp(3) with time zone,
  	"expiry_date" timestamp(3) with time zone,
  	"status" "enum__licencees_v_version_authorisations_status" DEFAULT 'current',
  	"number_key" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_licencees_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"documents_id" integer
  );
  
  ALTER TABLE "licencees" ADD COLUMN "logo_id" integer;
  ALTER TABLE "licencees" ADD COLUMN "location" varchar;
  ALTER TABLE "licencees" ADD COLUMN "phone" varchar;
  ALTER TABLE "licencees" ADD COLUMN "email" varchar;
  ALTER TABLE "licencees" ADD COLUMN "website" varchar;
  ALTER TABLE "licencees" ADD COLUMN "address" varchar;
  ALTER TABLE "licencees" ADD COLUMN "service_area" varchar;
  ALTER TABLE "_licencees_v" ADD COLUMN "version_logo_id" integer;
  ALTER TABLE "_licencees_v" ADD COLUMN "version_location" varchar;
  ALTER TABLE "_licencees_v" ADD COLUMN "version_phone" varchar;
  ALTER TABLE "_licencees_v" ADD COLUMN "version_email" varchar;
  ALTER TABLE "_licencees_v" ADD COLUMN "version_website" varchar;
  ALTER TABLE "_licencees_v" ADD COLUMN "version_address" varchar;
  ALTER TABLE "_licencees_v" ADD COLUMN "version_service_area" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "licence_categories_id" integer;
  ALTER TABLE "_licence_categories_v" ADD CONSTRAINT "_licence_categories_v_parent_id_licence_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."licence_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "licencees_authorisations" ADD CONSTRAINT "licencees_authorisations_category_id_licence_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."licence_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "licencees_authorisations" ADD CONSTRAINT "licencees_authorisations_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."licencees"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "licencees_rels" ADD CONSTRAINT "licencees_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."licencees"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "licencees_rels" ADD CONSTRAINT "licencees_rels_documents_fk" FOREIGN KEY ("documents_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_licencees_v_version_authorisations" ADD CONSTRAINT "_licencees_v_version_authorisations_category_id_licence_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."licence_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_licencees_v_version_authorisations" ADD CONSTRAINT "_licencees_v_version_authorisations_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_licencees_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_licencees_v_rels" ADD CONSTRAINT "_licencees_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_licencees_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_licencees_v_rels" ADD CONSTRAINT "_licencees_v_rels_documents_fk" FOREIGN KEY ("documents_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "licence_categories_slug_idx" ON "licence_categories" USING btree ("slug");
  CREATE INDEX "licence_categories_updated_at_idx" ON "licence_categories" USING btree ("updated_at");
  CREATE INDEX "licence_categories_created_at_idx" ON "licence_categories" USING btree ("created_at");
  CREATE INDEX "licence_categories__status_idx" ON "licence_categories" USING btree ("_status");
  CREATE INDEX "_licence_categories_v_parent_idx" ON "_licence_categories_v" USING btree ("parent_id");
  CREATE INDEX "_licence_categories_v_version_version_slug_idx" ON "_licence_categories_v" USING btree ("version_slug");
  CREATE INDEX "_licence_categories_v_version_version_updated_at_idx" ON "_licence_categories_v" USING btree ("version_updated_at");
  CREATE INDEX "_licence_categories_v_version_version_created_at_idx" ON "_licence_categories_v" USING btree ("version_created_at");
  CREATE INDEX "_licence_categories_v_version_version__status_idx" ON "_licence_categories_v" USING btree ("version__status");
  CREATE INDEX "_licence_categories_v_created_at_idx" ON "_licence_categories_v" USING btree ("created_at");
  CREATE INDEX "_licence_categories_v_updated_at_idx" ON "_licence_categories_v" USING btree ("updated_at");
  CREATE INDEX "_licence_categories_v_latest_idx" ON "_licence_categories_v" USING btree ("latest");
  CREATE INDEX "_licence_categories_v_autosave_idx" ON "_licence_categories_v" USING btree ("autosave");
  CREATE INDEX "licencees_authorisations_order_idx" ON "licencees_authorisations" USING btree ("_order");
  CREATE INDEX "licencees_authorisations_parent_id_idx" ON "licencees_authorisations" USING btree ("_parent_id");
  CREATE INDEX "licencees_authorisations_category_idx" ON "licencees_authorisations" USING btree ("category_id");
  CREATE INDEX "licencees_authorisations_number_key_idx" ON "licencees_authorisations" USING btree ("number_key");
  CREATE INDEX "licencees_rels_order_idx" ON "licencees_rels" USING btree ("order");
  CREATE INDEX "licencees_rels_parent_idx" ON "licencees_rels" USING btree ("parent_id");
  CREATE INDEX "licencees_rels_path_idx" ON "licencees_rels" USING btree ("path");
  CREATE INDEX "licencees_rels_documents_id_idx" ON "licencees_rels" USING btree ("documents_id");
  CREATE INDEX "_licencees_v_version_authorisations_order_idx" ON "_licencees_v_version_authorisations" USING btree ("_order");
  CREATE INDEX "_licencees_v_version_authorisations_parent_id_idx" ON "_licencees_v_version_authorisations" USING btree ("_parent_id");
  CREATE INDEX "_licencees_v_version_authorisations_category_idx" ON "_licencees_v_version_authorisations" USING btree ("category_id");
  CREATE INDEX "_licencees_v_version_authorisations_number_key_idx" ON "_licencees_v_version_authorisations" USING btree ("number_key");
  CREATE INDEX "_licencees_v_rels_order_idx" ON "_licencees_v_rels" USING btree ("order");
  CREATE INDEX "_licencees_v_rels_parent_idx" ON "_licencees_v_rels" USING btree ("parent_id");
  CREATE INDEX "_licencees_v_rels_path_idx" ON "_licencees_v_rels" USING btree ("path");
  CREATE INDEX "_licencees_v_rels_documents_id_idx" ON "_licencees_v_rels" USING btree ("documents_id");
  ALTER TABLE "licencees" ADD CONSTRAINT "licencees_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_licencees_v" ADD CONSTRAINT "_licencees_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_licence_categories_fk" FOREIGN KEY ("licence_categories_id") REFERENCES "public"."licence_categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "licencees_logo_idx" ON "licencees" USING btree ("logo_id");
  CREATE INDEX "_licencees_v_version_version_logo_idx" ON "_licencees_v" USING btree ("version_logo_id");
  CREATE INDEX "payload_locked_documents_rels_licence_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("licence_categories_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "licence_categories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_licence_categories_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "licencees_authorisations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "licencees_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_licencees_v_version_authorisations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_licencees_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "licence_categories" CASCADE;
  DROP TABLE "_licence_categories_v" CASCADE;
  DROP TABLE "licencees_authorisations" CASCADE;
  DROP TABLE "licencees_rels" CASCADE;
  DROP TABLE "_licencees_v_version_authorisations" CASCADE;
  DROP TABLE "_licencees_v_rels" CASCADE;
  ALTER TABLE "licencees" DROP CONSTRAINT "licencees_logo_id_media_id_fk";
  
  ALTER TABLE "_licencees_v" DROP CONSTRAINT "_licencees_v_version_logo_id_media_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_licence_categories_fk";
  
  ALTER TABLE "audit_log" ALTER COLUMN "target_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_audit_log_target_type";
  CREATE TYPE "public"."enum_audit_log_target_type" AS ENUM('user', 'media', 'document-files', 'documents', 'news', 'events', 'announcements', 'tenders', 'reports', 'faqs', 'licencees', 'customer-categories', 'tariff-schedules', 'pages', 'galleries', 'site-settings', 'about-ogserc', 'e2e-drafts');
  ALTER TABLE "audit_log" ALTER COLUMN "target_type" SET DATA TYPE "public"."enum_audit_log_target_type" USING "target_type"::"public"."enum_audit_log_target_type";
  DROP INDEX "licencees_logo_idx";
  DROP INDEX "_licencees_v_version_version_logo_idx";
  DROP INDEX "payload_locked_documents_rels_licence_categories_id_idx";
  ALTER TABLE "licencees" DROP COLUMN "logo_id";
  ALTER TABLE "licencees" DROP COLUMN "location";
  ALTER TABLE "licencees" DROP COLUMN "phone";
  ALTER TABLE "licencees" DROP COLUMN "email";
  ALTER TABLE "licencees" DROP COLUMN "website";
  ALTER TABLE "licencees" DROP COLUMN "address";
  ALTER TABLE "licencees" DROP COLUMN "service_area";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_logo_id";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_location";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_phone";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_email";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_website";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_address";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_service_area";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "licence_categories_id";
  DROP TYPE "public"."enum_licence_categories_status";
  DROP TYPE "public"."enum__licence_categories_v_version_status";
  DROP TYPE "public"."enum_licencees_authorisations_kind";
  DROP TYPE "public"."enum_licencees_authorisations_issued_by";
  DROP TYPE "public"."enum_licencees_authorisations_status";
  DROP TYPE "public"."enum__licencees_v_version_authorisations_kind";
  DROP TYPE "public"."enum__licencees_v_version_authorisations_issued_by";
  DROP TYPE "public"."enum__licencees_v_version_authorisations_status";`)
}
