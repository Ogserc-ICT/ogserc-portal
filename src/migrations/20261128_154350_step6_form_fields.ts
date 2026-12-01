import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "documents" ADD COLUMN "version" varchar;
  ALTER TABLE "documents" ADD COLUMN "registration_schedule_category" varchar;
  ALTER TABLE "documents" ADD COLUMN "registration_fee" varchar;
  ALTER TABLE "_documents_v" ADD COLUMN "version_version" varchar;
  ALTER TABLE "_documents_v" ADD COLUMN "version_registration_schedule_category" varchar;
  ALTER TABLE "_documents_v" ADD COLUMN "version_registration_fee" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "documents" DROP COLUMN "version";
  ALTER TABLE "documents" DROP COLUMN "registration_schedule_category";
  ALTER TABLE "documents" DROP COLUMN "registration_fee";
  ALTER TABLE "_documents_v" DROP COLUMN "version_version";
  ALTER TABLE "_documents_v" DROP COLUMN "version_registration_schedule_category";
  ALTER TABLE "_documents_v" DROP COLUMN "version_registration_fee";`)
}
