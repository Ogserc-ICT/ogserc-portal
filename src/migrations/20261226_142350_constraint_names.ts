import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Payload 3.97 (D-153) gives foreign keys whose names pass Postgres's 63 characters a short name with
// a hash, where Postgres used to cut them off. This renames the four we have, so later generated
// migrations find them. Rules and data are unchanged. (Postgres cuts the long names below the same
// way, so they match.)

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "_documents_v" DROP CONSTRAINT "_documents_v_version_consultation_final_document_id_documents_id_fk";
  ALTER TABLE "_licencees_v_version_authorisations" DROP CONSTRAINT "_licencees_v_version_authorisations_category_id_licence_categories_id_fk";
  ALTER TABLE "tariff_schedules_rates" DROP CONSTRAINT "tariff_schedules_rates_customer_category_id_customer_categories_id_fk";
  ALTER TABLE "_tariff_schedules_v_version_rates" DROP CONSTRAINT "_tariff_schedules_v_version_rates_customer_category_id_customer_categories_id_fk";
  ALTER TABLE "_documents_v" ADD CONSTRAINT "_documents_v_version_consultation_final_document_id_b1770afa_fk" FOREIGN KEY ("version_consultation_final_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_licencees_v_version_authorisations" ADD CONSTRAINT "_licencees_v_version_authorisations_category_id_lic_fbde317d_fk" FOREIGN KEY ("category_id") REFERENCES "public"."licence_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tariff_schedules_rates" ADD CONSTRAINT "tariff_schedules_rates_customer_category_id_custome_62dfe5f4_fk" FOREIGN KEY ("customer_category_id") REFERENCES "public"."customer_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tariff_schedules_v_version_rates" ADD CONSTRAINT "_tariff_schedules_v_version_rates_customer_category_3ba400cb_fk" FOREIGN KEY ("customer_category_id") REFERENCES "public"."customer_categories"("id") ON DELETE set null ON UPDATE no action;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "_documents_v" DROP CONSTRAINT "_documents_v_version_consultation_final_document_id_b1770afa_fk";
  ALTER TABLE "_licencees_v_version_authorisations" DROP CONSTRAINT "_licencees_v_version_authorisations_category_id_lic_fbde317d_fk";
  ALTER TABLE "tariff_schedules_rates" DROP CONSTRAINT "tariff_schedules_rates_customer_category_id_custome_62dfe5f4_fk";
  ALTER TABLE "_tariff_schedules_v_version_rates" DROP CONSTRAINT "_tariff_schedules_v_version_rates_customer_category_3ba400cb_fk";
  ALTER TABLE "_documents_v" ADD CONSTRAINT "_documents_v_version_consultation_final_document_id_documents_id_fk" FOREIGN KEY ("version_consultation_final_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_licencees_v_version_authorisations" ADD CONSTRAINT "_licencees_v_version_authorisations_category_id_licence_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."licence_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tariff_schedules_rates" ADD CONSTRAINT "tariff_schedules_rates_customer_category_id_customer_categories_id_fk" FOREIGN KEY ("customer_category_id") REFERENCES "public"."customer_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tariff_schedules_v_version_rates" ADD CONSTRAINT "_tariff_schedules_v_version_rates_customer_category_id_customer_categories_id_fk" FOREIGN KEY ("customer_category_id") REFERENCES "public"."customer_categories"("id") ON DELETE set null ON UPDATE no action;`)
}
