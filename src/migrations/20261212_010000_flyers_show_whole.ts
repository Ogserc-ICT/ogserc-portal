import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The two flyers already in the Media library are shown whole, not cropped (D-139): the 16 December
// stakeholder meeting card and the consultation paper's cover, whose text the crop cut off. Matched
// by file name; Payload adds "-1", "-2" to a repeated name, hence the prefix match. Staff can untick
// either in the Media library.

const FLYERS = ['stakeholder-meeting-card', 'consultation-cp-2026-001']

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const name of FLYERS) {
    await db.execute(sql`UPDATE "media" SET "show_whole" = true WHERE "filename" LIKE ${`${name}%`};`)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const name of FLYERS) {
    await db.execute(sql`UPDATE "media" SET "show_whole" = false WHERE "filename" LIKE ${`${name}%`};`)
  }
}
