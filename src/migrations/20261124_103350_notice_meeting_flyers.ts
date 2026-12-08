import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Announcements gain a meeting's date, time and venue, and flyers (images), for the stakeholders
// meeting notice (2026-12-08). Made on 2026-12-08 but dated just before 20261124_103400_real_content,
// the first data migration that writes announcements: data migrations write through today's config,
// so on a fresh database these columns must already exist (the D-103 rule, D-111). The
// live database runs it anyway, as Payload runs every migration it has not recorded. The newest
// snapshot (20261207_112550) includes these columns, so the next migrate:create does not add them again.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "announcements" ADD COLUMN "meeting_date" timestamp(3) with time zone;
  ALTER TABLE "announcements" ADD COLUMN "meeting_time" varchar;
  ALTER TABLE "announcements" ADD COLUMN "meeting_venue" varchar;
  ALTER TABLE "announcements" ADD COLUMN "meeting_address" varchar;
  ALTER TABLE "announcements_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_meeting_date" timestamp(3) with time zone;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_meeting_time" varchar;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_meeting_venue" varchar;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_meeting_address" varchar;
  ALTER TABLE "_announcements_v_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "announcements_rels" ADD CONSTRAINT "announcements_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v_rels" ADD CONSTRAINT "_announcements_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "announcements_rels_media_id_idx" ON "announcements_rels" USING btree ("media_id");
  CREATE INDEX "_announcements_v_rels_media_id_idx" ON "_announcements_v_rels" USING btree ("media_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "announcements_rels" DROP CONSTRAINT "announcements_rels_media_fk";
  
  ALTER TABLE "_announcements_v_rels" DROP CONSTRAINT "_announcements_v_rels_media_fk";
  
  DROP INDEX "announcements_rels_media_id_idx";
  DROP INDEX "_announcements_v_rels_media_id_idx";
  ALTER TABLE "announcements" DROP COLUMN "meeting_date";
  ALTER TABLE "announcements" DROP COLUMN "meeting_time";
  ALTER TABLE "announcements" DROP COLUMN "meeting_venue";
  ALTER TABLE "announcements" DROP COLUMN "meeting_address";
  ALTER TABLE "announcements_rels" DROP COLUMN "media_id";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_meeting_date";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_meeting_time";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_meeting_venue";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_meeting_address";
  ALTER TABLE "_announcements_v_rels" DROP COLUMN "media_id";`)
}
