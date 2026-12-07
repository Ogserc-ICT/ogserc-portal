import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "licence_categories_requirements" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "_licence_categories_v_version_requirements" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "licence_categories" ADD COLUMN "description" jsonb;
  ALTER TABLE "licence_categories" ADD COLUMN "application_form_link" varchar;
  ALTER TABLE "licence_categories" ADD COLUMN "application_form_label" varchar;
  ALTER TABLE "licence_categories" ADD COLUMN "guidelines_link" varchar;
  ALTER TABLE "licence_categories" ADD COLUMN "guidelines_label" varchar;
  ALTER TABLE "licence_categories" ADD COLUMN "fees_text" varchar;
  ALTER TABLE "licence_categories" ADD COLUMN "fees_link" varchar;
  ALTER TABLE "licence_categories" ADD COLUMN "fees_label" varchar;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_description" jsonb;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_application_form_link" varchar;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_application_form_label" varchar;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_guidelines_link" varchar;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_guidelines_label" varchar;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_fees_text" varchar;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_fees_link" varchar;
  ALTER TABLE "_licence_categories_v" ADD COLUMN "version_fees_label" varchar;
  ALTER TABLE "licence_categories_requirements" ADD CONSTRAINT "licence_categories_requirements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."licence_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_licence_categories_v_version_requirements" ADD CONSTRAINT "_licence_categories_v_version_requirements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_licence_categories_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "licence_categories_requirements_order_idx" ON "licence_categories_requirements" USING btree ("_order");
  CREATE INDEX "licence_categories_requirements_parent_id_idx" ON "licence_categories_requirements" USING btree ("_parent_id");
  CREATE INDEX "_licence_categories_v_version_requirements_order_idx" ON "_licence_categories_v_version_requirements" USING btree ("_order");
  CREATE INDEX "_licence_categories_v_version_requirements_parent_id_idx" ON "_licence_categories_v_version_requirements" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "licence_categories_requirements" CASCADE;
  DROP TABLE "_licence_categories_v_version_requirements" CASCADE;
  ALTER TABLE "licence_categories" DROP COLUMN "description";
  ALTER TABLE "licence_categories" DROP COLUMN "application_form_link";
  ALTER TABLE "licence_categories" DROP COLUMN "application_form_label";
  ALTER TABLE "licence_categories" DROP COLUMN "guidelines_link";
  ALTER TABLE "licence_categories" DROP COLUMN "guidelines_label";
  ALTER TABLE "licence_categories" DROP COLUMN "fees_text";
  ALTER TABLE "licence_categories" DROP COLUMN "fees_link";
  ALTER TABLE "licence_categories" DROP COLUMN "fees_label";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_description";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_application_form_link";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_application_form_label";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_guidelines_link";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_guidelines_label";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_fees_text";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_fees_link";
  ALTER TABLE "_licence_categories_v" DROP COLUMN "version_fees_label";`)
}
