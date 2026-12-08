import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Site settings gain "Show only the first slide" (D-112). Made on 2026-12-08 but dated just before
// 20261124_103400_real_content, the first data migration that writes the site settings, so a fresh
// database has the column first (the D-103 rule, as 20261124_103350). The newest snapshot
// (20261207_112550) includes it, so the next migrate:create does not add it again.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "hero_first_slide_only" boolean DEFAULT false;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_hero_first_slide_only" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "hero_first_slide_only";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_hero_first_slide_only";`)
}
