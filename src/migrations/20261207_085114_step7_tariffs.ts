import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_licencees_licence_category" AS ENUM('generation', 'transmission', 'distribution', 'trading', 'supply');
  CREATE TYPE "public"."enum_licencees_licence_status" AS ENUM('current', 'suspended', 'expired', 'revoked');
  CREATE TYPE "public"."enum_licencees_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__licencees_v_version_licence_category" AS ENUM('generation', 'transmission', 'distribution', 'trading', 'supply');
  CREATE TYPE "public"."enum__licencees_v_version_licence_status" AS ENUM('current', 'suspended', 'expired', 'revoked');
  CREATE TYPE "public"."enum__licencees_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_customer_categories_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__customer_categories_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_tariff_schedules_basis" AS ENUM('transitional', 'tariff-order');
  CREATE TYPE "public"."enum_tariff_schedules_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__tariff_schedules_v_version_basis" AS ENUM('transitional', 'tariff-order');
  CREATE TYPE "public"."enum__tariff_schedules_v_version_status" AS ENUM('draft', 'published');
  ALTER TYPE "public"."enum_audit_log_target_type" ADD VALUE 'licencees' BEFORE 'pages';
  ALTER TYPE "public"."enum_audit_log_target_type" ADD VALUE 'customer-categories' BEFORE 'pages';
  ALTER TYPE "public"."enum_audit_log_target_type" ADD VALUE 'tariff-schedules' BEFORE 'pages';
  CREATE TABLE "licencees" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"short_name" varchar,
  	"licence_category" "enum_licencees_licence_category",
  	"licence_status" "enum_licencees_licence_status" DEFAULT 'current',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_licencees_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_licencees_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_short_name" varchar,
  	"version_licence_category" "enum__licencees_v_version_licence_category",
  	"version_licence_status" "enum__licencees_v_version_licence_status" DEFAULT 'current',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__licencees_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "customer_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"code" varchar,
  	"order" numeric DEFAULT 100,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_customer_categories_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_customer_categories_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_code" varchar,
  	"version_order" numeric DEFAULT 100,
  	"version_description" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__customer_categories_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "tariff_schedules_rates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"customer_category_id" integer,
  	"band" varchar,
  	"energy_charge" numeric,
  	"fixed_charge" numeric,
  	"energy_cap_kwh" numeric,
  	"notes" varchar
  );
  
  CREATE TABLE "tariff_schedules" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"provider_id" integer,
  	"basis" "enum_tariff_schedules_basis" DEFAULT 'tariff-order',
  	"tariff_order_id" integer,
  	"effective_from" timestamp(3) with time zone,
  	"effective_to" timestamp(3) with time zone,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_tariff_schedules_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_tariff_schedules_v_version_rates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_category_id" integer,
  	"band" varchar,
  	"energy_charge" numeric,
  	"fixed_charge" numeric,
  	"energy_cap_kwh" numeric,
  	"notes" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_tariff_schedules_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_provider_id" integer,
  	"version_basis" "enum__tariff_schedules_v_version_basis" DEFAULT 'tariff-order',
  	"version_tariff_order_id" integer,
  	"version_effective_from" timestamp(3) with time zone,
  	"version_effective_to" timestamp(3) with time zone,
  	"version_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__tariff_schedules_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "licencees_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "customer_categories_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tariff_schedules_id" integer;
  ALTER TABLE "_licencees_v" ADD CONSTRAINT "_licencees_v_parent_id_licencees_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."licencees"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_customer_categories_v" ADD CONSTRAINT "_customer_categories_v_parent_id_customer_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."customer_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tariff_schedules_rates" ADD CONSTRAINT "tariff_schedules_rates_customer_category_id_customer_categories_id_fk" FOREIGN KEY ("customer_category_id") REFERENCES "public"."customer_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tariff_schedules_rates" ADD CONSTRAINT "tariff_schedules_rates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tariff_schedules"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tariff_schedules" ADD CONSTRAINT "tariff_schedules_provider_id_licencees_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."licencees"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tariff_schedules" ADD CONSTRAINT "tariff_schedules_tariff_order_id_documents_id_fk" FOREIGN KEY ("tariff_order_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tariff_schedules_v_version_rates" ADD CONSTRAINT "_tariff_schedules_v_version_rates_customer_category_id_customer_categories_id_fk" FOREIGN KEY ("customer_category_id") REFERENCES "public"."customer_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tariff_schedules_v_version_rates" ADD CONSTRAINT "_tariff_schedules_v_version_rates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_tariff_schedules_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tariff_schedules_v" ADD CONSTRAINT "_tariff_schedules_v_parent_id_tariff_schedules_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tariff_schedules"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tariff_schedules_v" ADD CONSTRAINT "_tariff_schedules_v_version_provider_id_licencees_id_fk" FOREIGN KEY ("version_provider_id") REFERENCES "public"."licencees"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tariff_schedules_v" ADD CONSTRAINT "_tariff_schedules_v_version_tariff_order_id_documents_id_fk" FOREIGN KEY ("version_tariff_order_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "licencees_slug_idx" ON "licencees" USING btree ("slug");
  CREATE INDEX "licencees_licence_category_idx" ON "licencees" USING btree ("licence_category");
  CREATE INDEX "licencees_licence_status_idx" ON "licencees" USING btree ("licence_status");
  CREATE INDEX "licencees_updated_at_idx" ON "licencees" USING btree ("updated_at");
  CREATE INDEX "licencees_created_at_idx" ON "licencees" USING btree ("created_at");
  CREATE INDEX "licencees__status_idx" ON "licencees" USING btree ("_status");
  CREATE INDEX "_licencees_v_parent_idx" ON "_licencees_v" USING btree ("parent_id");
  CREATE INDEX "_licencees_v_version_version_slug_idx" ON "_licencees_v" USING btree ("version_slug");
  CREATE INDEX "_licencees_v_version_version_licence_category_idx" ON "_licencees_v" USING btree ("version_licence_category");
  CREATE INDEX "_licencees_v_version_version_licence_status_idx" ON "_licencees_v" USING btree ("version_licence_status");
  CREATE INDEX "_licencees_v_version_version_updated_at_idx" ON "_licencees_v" USING btree ("version_updated_at");
  CREATE INDEX "_licencees_v_version_version_created_at_idx" ON "_licencees_v" USING btree ("version_created_at");
  CREATE INDEX "_licencees_v_version_version__status_idx" ON "_licencees_v" USING btree ("version__status");
  CREATE INDEX "_licencees_v_created_at_idx" ON "_licencees_v" USING btree ("created_at");
  CREATE INDEX "_licencees_v_updated_at_idx" ON "_licencees_v" USING btree ("updated_at");
  CREATE INDEX "_licencees_v_latest_idx" ON "_licencees_v" USING btree ("latest");
  CREATE INDEX "_licencees_v_autosave_idx" ON "_licencees_v" USING btree ("autosave");
  CREATE INDEX "customer_categories_updated_at_idx" ON "customer_categories" USING btree ("updated_at");
  CREATE INDEX "customer_categories_created_at_idx" ON "customer_categories" USING btree ("created_at");
  CREATE INDEX "customer_categories__status_idx" ON "customer_categories" USING btree ("_status");
  CREATE INDEX "_customer_categories_v_parent_idx" ON "_customer_categories_v" USING btree ("parent_id");
  CREATE INDEX "_customer_categories_v_version_version_updated_at_idx" ON "_customer_categories_v" USING btree ("version_updated_at");
  CREATE INDEX "_customer_categories_v_version_version_created_at_idx" ON "_customer_categories_v" USING btree ("version_created_at");
  CREATE INDEX "_customer_categories_v_version_version__status_idx" ON "_customer_categories_v" USING btree ("version__status");
  CREATE INDEX "_customer_categories_v_created_at_idx" ON "_customer_categories_v" USING btree ("created_at");
  CREATE INDEX "_customer_categories_v_updated_at_idx" ON "_customer_categories_v" USING btree ("updated_at");
  CREATE INDEX "_customer_categories_v_latest_idx" ON "_customer_categories_v" USING btree ("latest");
  CREATE INDEX "_customer_categories_v_autosave_idx" ON "_customer_categories_v" USING btree ("autosave");
  CREATE INDEX "tariff_schedules_rates_order_idx" ON "tariff_schedules_rates" USING btree ("_order");
  CREATE INDEX "tariff_schedules_rates_parent_id_idx" ON "tariff_schedules_rates" USING btree ("_parent_id");
  CREATE INDEX "tariff_schedules_rates_customer_category_idx" ON "tariff_schedules_rates" USING btree ("customer_category_id");
  CREATE INDEX "tariff_schedules_provider_idx" ON "tariff_schedules" USING btree ("provider_id");
  CREATE INDEX "tariff_schedules_tariff_order_idx" ON "tariff_schedules" USING btree ("tariff_order_id");
  CREATE INDEX "tariff_schedules_effective_from_idx" ON "tariff_schedules" USING btree ("effective_from");
  CREATE INDEX "tariff_schedules_updated_at_idx" ON "tariff_schedules" USING btree ("updated_at");
  CREATE INDEX "tariff_schedules_created_at_idx" ON "tariff_schedules" USING btree ("created_at");
  CREATE INDEX "tariff_schedules__status_idx" ON "tariff_schedules" USING btree ("_status");
  CREATE INDEX "_tariff_schedules_v_version_rates_order_idx" ON "_tariff_schedules_v_version_rates" USING btree ("_order");
  CREATE INDEX "_tariff_schedules_v_version_rates_parent_id_idx" ON "_tariff_schedules_v_version_rates" USING btree ("_parent_id");
  CREATE INDEX "_tariff_schedules_v_version_rates_customer_category_idx" ON "_tariff_schedules_v_version_rates" USING btree ("customer_category_id");
  CREATE INDEX "_tariff_schedules_v_parent_idx" ON "_tariff_schedules_v" USING btree ("parent_id");
  CREATE INDEX "_tariff_schedules_v_version_version_provider_idx" ON "_tariff_schedules_v" USING btree ("version_provider_id");
  CREATE INDEX "_tariff_schedules_v_version_version_tariff_order_idx" ON "_tariff_schedules_v" USING btree ("version_tariff_order_id");
  CREATE INDEX "_tariff_schedules_v_version_version_effective_from_idx" ON "_tariff_schedules_v" USING btree ("version_effective_from");
  CREATE INDEX "_tariff_schedules_v_version_version_updated_at_idx" ON "_tariff_schedules_v" USING btree ("version_updated_at");
  CREATE INDEX "_tariff_schedules_v_version_version_created_at_idx" ON "_tariff_schedules_v" USING btree ("version_created_at");
  CREATE INDEX "_tariff_schedules_v_version_version__status_idx" ON "_tariff_schedules_v" USING btree ("version__status");
  CREATE INDEX "_tariff_schedules_v_created_at_idx" ON "_tariff_schedules_v" USING btree ("created_at");
  CREATE INDEX "_tariff_schedules_v_updated_at_idx" ON "_tariff_schedules_v" USING btree ("updated_at");
  CREATE INDEX "_tariff_schedules_v_latest_idx" ON "_tariff_schedules_v" USING btree ("latest");
  CREATE INDEX "_tariff_schedules_v_autosave_idx" ON "_tariff_schedules_v" USING btree ("autosave");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_licencees_fk" FOREIGN KEY ("licencees_id") REFERENCES "public"."licencees"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_customer_categories_fk" FOREIGN KEY ("customer_categories_id") REFERENCES "public"."customer_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tariff_schedules_fk" FOREIGN KEY ("tariff_schedules_id") REFERENCES "public"."tariff_schedules"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_licencees_id_idx" ON "payload_locked_documents_rels" USING btree ("licencees_id");
  CREATE INDEX "payload_locked_documents_rels_customer_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("customer_categories_id");
  CREATE INDEX "payload_locked_documents_rels_tariff_schedules_id_idx" ON "payload_locked_documents_rels" USING btree ("tariff_schedules_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "licencees" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_licencees_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "customer_categories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_customer_categories_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tariff_schedules_rates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tariff_schedules" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tariff_schedules_v_version_rates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tariff_schedules_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "licencees" CASCADE;
  DROP TABLE "_licencees_v" CASCADE;
  DROP TABLE "customer_categories" CASCADE;
  DROP TABLE "_customer_categories_v" CASCADE;
  DROP TABLE "tariff_schedules_rates" CASCADE;
  DROP TABLE "tariff_schedules" CASCADE;
  DROP TABLE "_tariff_schedules_v_version_rates" CASCADE;
  DROP TABLE "_tariff_schedules_v" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_licencees_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_customer_categories_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tariff_schedules_fk";
  
  ALTER TABLE "audit_log" ALTER COLUMN "target_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_audit_log_target_type";
  CREATE TYPE "public"."enum_audit_log_target_type" AS ENUM('user', 'media', 'document-files', 'documents', 'news', 'events', 'announcements', 'tenders', 'reports', 'faqs', 'pages', 'galleries', 'site-settings', 'about-ogserc', 'e2e-drafts');
  ALTER TABLE "audit_log" ALTER COLUMN "target_type" SET DATA TYPE "public"."enum_audit_log_target_type" USING "target_type"::"public"."enum_audit_log_target_type";
  DROP INDEX "payload_locked_documents_rels_licencees_id_idx";
  DROP INDEX "payload_locked_documents_rels_customer_categories_id_idx";
  DROP INDEX "payload_locked_documents_rels_tariff_schedules_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "licencees_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "customer_categories_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tariff_schedules_id";
  DROP TYPE "public"."enum_licencees_licence_category";
  DROP TYPE "public"."enum_licencees_licence_status";
  DROP TYPE "public"."enum_licencees_status";
  DROP TYPE "public"."enum__licencees_v_version_licence_category";
  DROP TYPE "public"."enum__licencees_v_version_licence_status";
  DROP TYPE "public"."enum__licencees_v_version_status";
  DROP TYPE "public"."enum_customer_categories_status";
  DROP TYPE "public"."enum__customer_categories_v_version_status";
  DROP TYPE "public"."enum_tariff_schedules_basis";
  DROP TYPE "public"."enum_tariff_schedules_status";
  DROP TYPE "public"."enum__tariff_schedules_v_version_basis";
  DROP TYPE "public"."enum__tariff_schedules_v_version_status";`)
}
