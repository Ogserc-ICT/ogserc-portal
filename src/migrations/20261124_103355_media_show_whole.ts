import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Media's "Show the whole image" checkbox (D-139). Dated before 20261124_103400_real_content, the
// first data migration that uploads media: data migrations write through today's config, so on a
// fresh database this column must exist first (the D-103 rule). The live server runs it anyway, as
// it runs every migration it has not recorded. The newest snapshot
// (20261207_112550_step8_licence_category_details.json) includes the column too.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ADD COLUMN "show_whole" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" DROP COLUMN "show_whole";`)
}
