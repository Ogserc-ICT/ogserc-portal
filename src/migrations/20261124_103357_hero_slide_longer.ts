import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Homepage slides gain "Show this slide longer" (D-158). Made on 2026-12-29 but dated before
// 20261124_103400_real_content, the first data migration that writes the site settings, so a fresh
// database has the column first (the D-103 rule). On the live server Payload runs it anyway, as it
// runs every migration it has not recorded. The newest snapshot
// (20261226_142350_constraint_names.json) includes it, so the next migrate:create does not add it again.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_hero_slides" ADD COLUMN "show_longer" boolean DEFAULT false;
  ALTER TABLE "_site_settings_v_version_hero_slides" ADD COLUMN "show_longer" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_hero_slides" DROP COLUMN "show_longer";
  ALTER TABLE "_site_settings_v_version_hero_slides" DROP COLUMN "show_longer";`)
}
