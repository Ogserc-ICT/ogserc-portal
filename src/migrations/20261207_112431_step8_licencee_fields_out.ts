import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "licencees_licence_category_idx";
  DROP INDEX "licencees_licence_status_idx";
  DROP INDEX "_licencees_v_version_version_licence_category_idx";
  DROP INDEX "_licencees_v_version_version_licence_status_idx";
  ALTER TABLE "licencees" DROP COLUMN "licence_category";
  ALTER TABLE "licencees" DROP COLUMN "licence_status";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_licence_category";
  ALTER TABLE "_licencees_v" DROP COLUMN "version_licence_status";
  DROP TYPE "public"."enum_licencees_licence_category";
  DROP TYPE "public"."enum_licencees_licence_status";
  DROP TYPE "public"."enum__licencees_v_version_licence_category";
  DROP TYPE "public"."enum__licencees_v_version_licence_status";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_licencees_licence_category" AS ENUM('generation', 'transmission', 'distribution', 'trading', 'supply');
  CREATE TYPE "public"."enum_licencees_licence_status" AS ENUM('current', 'suspended', 'expired', 'revoked');
  CREATE TYPE "public"."enum__licencees_v_version_licence_category" AS ENUM('generation', 'transmission', 'distribution', 'trading', 'supply');
  CREATE TYPE "public"."enum__licencees_v_version_licence_status" AS ENUM('current', 'suspended', 'expired', 'revoked');
  ALTER TABLE "licencees" ADD COLUMN "licence_category" "enum_licencees_licence_category";
  ALTER TABLE "licencees" ADD COLUMN "licence_status" "enum_licencees_licence_status" DEFAULT 'current';
  ALTER TABLE "_licencees_v" ADD COLUMN "version_licence_category" "enum__licencees_v_version_licence_category";
  ALTER TABLE "_licencees_v" ADD COLUMN "version_licence_status" "enum__licencees_v_version_licence_status" DEFAULT 'current';
  CREATE INDEX "licencees_licence_category_idx" ON "licencees" USING btree ("licence_category");
  CREATE INDEX "licencees_licence_status_idx" ON "licencees" USING btree ("licence_status");
  CREATE INDEX "_licencees_v_version_version_licence_category_idx" ON "_licencees_v" USING btree ("version_licence_category");
  CREATE INDEX "_licencees_v_version_version_licence_status_idx" ON "_licencees_v" USING btree ("version_licence_status");`)
}
