import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The homepage redesign's settings (D-138): each slide's highlighted ending, and the registration
// deadline notice (D-133). Dated before 20261124_103400_real_content, the first data migration that
// writes the site settings: data migrations write through today's config, so on a fresh database
// these columns must exist first (the D-103 rule). On the live server Payload runs it anyway, as it
// runs every migration it has not recorded. The newest snapshot
// (20261207_112550_step8_licence_category_details.json) includes these columns too, so the next
// migrate:create does not add them again.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_hero_slides" ADD COLUMN "headline_highlight" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "registration_notice_enabled" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "registration_notice_deadline" timestamp(3) with time zone;
  ALTER TABLE "site_settings" ADD COLUMN "registration_notice_label" varchar DEFAULT 'Registration deadline';
  ALTER TABLE "site_settings" ADD COLUMN "registration_notice_text" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "registration_notice_action_label" varchar DEFAULT 'Register now';
  ALTER TABLE "site_settings" ADD COLUMN "registration_notice_action_link" varchar;
  ALTER TABLE "_site_settings_v_version_hero_slides" ADD COLUMN "headline_highlight" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_registration_notice_enabled" boolean DEFAULT false;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_registration_notice_deadline" timestamp(3) with time zone;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_registration_notice_label" varchar DEFAULT 'Registration deadline';
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_registration_notice_text" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_registration_notice_action_label" varchar DEFAULT 'Register now';
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_registration_notice_action_link" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_hero_slides" DROP COLUMN "headline_highlight";
  ALTER TABLE "site_settings" DROP COLUMN "registration_notice_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "registration_notice_deadline";
  ALTER TABLE "site_settings" DROP COLUMN "registration_notice_label";
  ALTER TABLE "site_settings" DROP COLUMN "registration_notice_text";
  ALTER TABLE "site_settings" DROP COLUMN "registration_notice_action_label";
  ALTER TABLE "site_settings" DROP COLUMN "registration_notice_action_link";
  ALTER TABLE "_site_settings_v_version_hero_slides" DROP COLUMN "headline_highlight";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_registration_notice_enabled";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_registration_notice_deadline";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_registration_notice_label";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_registration_notice_text";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_registration_notice_action_label";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_registration_notice_action_link";`)
}
