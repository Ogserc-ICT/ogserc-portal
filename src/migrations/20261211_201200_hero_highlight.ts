import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The design shows the first slide's last words on their own line in the accent colour (D-138).
// Presentation only: the wording is unchanged, and staff can clear it in Site settings. It sets the
// ending only where the slide still has its original headline and no ending, so it never replaces
// staff's work.

const HEADLINE = 'Electricity for all in Ogun State'
const HIGHLIGHT = 'in Ogun State'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "site_settings_hero_slides" SET "headline_highlight" = ${HIGHLIGHT}
    WHERE "headline" = ${HEADLINE} AND "headline_highlight" IS NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "site_settings_hero_slides" SET "headline_highlight" = NULL
    WHERE "headline" = ${HEADLINE} AND "headline_highlight" = ${HIGHLIGHT};`)
}
