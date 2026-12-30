import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'

import { allowAll, isPublisherOrAbove } from '../access'
import { PUBLIC_READ } from '../access/two-factor'
import { dayField, validateHttpsUrl, validateSiteLink } from '../fields/common'
import { changedFields, recordAudit, requestActor } from '../lib/audit/record'

// Site-wide settings (FR-CMS-01, D-093): the text and links that appear on many pages, so staff can
// change them without a developer: contact details, office hours, departments, social links, the
// footer summary and the homepage hero slides (FR-WEB-08). Public to read (they are on every page);
// publishers and administrators change them, and each change is in the audit log. Build step 4
// slice 5 makes the homepage, footer and contact page read them, replacing placeholder-content.ts.

/** Why a map address is not Google Maps' embed address, or true (the CSP allows only that, D-058). */
export function validateMapEmbed(value: unknown): string | true {
  if (value === undefined || value === null || value === '') return true
  return typeof value === 'string' && value.startsWith('https://www.google.com/maps/embed?') && value.length <= 1000
    ? true
    : 'Paste the address from Google Maps’ “Embed a map” code, starting with https://www.google.com/maps/embed?'
}

const SOCIAL_NETWORKS = [
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'x', label: 'X' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'youtube', label: 'YouTube' },
]

const SETTINGS_FIELDS = ['contact', 'officeHours', 'departments', 'socialLinks', 'footerSummary', 'heroSlides', 'registrationNotice']

const auditSettings: GlobalAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const fields = changedFields(SETTINGS_FIELDS, previousDoc, doc)
  if (fields.length > 0) {
    await recordAudit(req, { action: 'settings.updated', actor: requestActor(req), target: { type: 'site-settings', id: 'site-settings', label: 'Site settings' }, details: { fields } })
  }
  return doc
}

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { description: 'Contact details, office hours, social links, the footer text and the homepage slides. Changes show on the site straight away.' },
  custom: PUBLIC_READ,
  access: {
    read: allowAll,
    update: isPublisherOrAbove,
  },
  versions: { max: 50 },
  hooks: { afterChange: [auditSettings] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contact',
          fields: [
            {
              name: 'contact',
              type: 'group',
              fields: [
                {
                  name: 'introduction',
                  type: 'textarea',
                  maxLength: 400,
                  admin: { description: 'The contact page’s opening sentence.' },
                },
                {
                  name: 'addressLines',
                  type: 'array',
                  minRows: 1,
                  maxRows: 6,
                  fields: [{ name: 'line', type: 'text', required: true, maxLength: 120 }],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'phone', type: 'text', required: true, maxLength: 40 },
                    { name: 'email', type: 'email', required: true },
                  ],
                },
                { name: 'mapPlace', label: 'Map description', type: 'text', maxLength: 120, admin: { description: 'Read to screen readers, for example "OGSERC head office, OPIC Towers, Abeokuta".' } },
                { name: 'mapLink', label: 'Google Maps link', type: 'text', validate: validateHttpsUrl },
                { name: 'mapEmbed', label: 'Google Maps embed address', type: 'text', validate: validateMapEmbed },
              ],
            },
            {
              name: 'officeHours',
              type: 'array',
              maxRows: 7,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'days', type: 'text', required: true, maxLength: 80 },
                    { name: 'hours', type: 'text', required: true, maxLength: 80 },
                  ],
                },
              ],
            },
            {
              name: 'departments',
              type: 'array',
              maxRows: 20,
              admin: { description: 'The contact page’s list (FR-CNT-01).' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true, maxLength: 80 },
                    { name: 'email', type: 'email', required: true },
                  ],
                },
                { name: 'description', type: 'text', maxLength: 200 },
              ],
            },
          ],
        },
        {
          label: 'Footer and social',
          fields: [
            { name: 'footerSummary', type: 'textarea', maxLength: 300 },
            {
              name: 'socialLinks',
              type: 'array',
              maxRows: 10,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'network', type: 'select', required: true, options: SOCIAL_NETWORKS },
                    { name: 'url', type: 'text', required: true, validate: validateHttpsUrl },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Homepage slides',
          fields: [
            {
              name: 'heroFirstSlideOnly',
              label: 'Show only the first slide',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Holds the first slide on the homepage with no slideshow, for example for an announcement until its date. Untick it to bring the slideshow back; the other slides are kept.',
              },
            },
            {
              name: 'heroSlides',
              type: 'array',
              maxRows: 6,
              admin: {
                description:
                  'The homepage slideshow (FR-WEB-08). Each slide: a photograph OGSERC has the right to publish, a headline and one button. Text sits on a dark overlay, so any photograph keeps it readable.',
              },
              fields: [
                { name: 'image', type: 'upload', relationTo: 'media', required: true },
                { name: 'headline', type: 'text', required: true, maxLength: 90 },
                {
                  name: 'headlineHighlight',
                  label: 'Highlighted ending',
                  type: 'text',
                  maxLength: 60,
                  validate: validateHeadlineHighlight,
                  admin: {
                    description:
                      'Optional: the last words of the headline, copied exactly, to show on their own line in green (gold in dark mode). For example "in Ogun State".',
                  },
                },
                { name: 'text', type: 'textarea', maxLength: 200 },
                {
                  type: 'row',
                  fields: [
                    { name: 'actionLabel', label: 'Button text', type: 'text', required: true, maxLength: 40 },
                    {
                      name: 'actionContext',
                      label: 'Button text for screen readers (added after it)',
                      type: 'text',
                      maxLength: 60,
                      admin: { description: 'Optional, for example "about OGSERC" after "Learn more".' },
                    },
                    { name: 'actionLink', label: 'Button link', type: 'text', required: true, validate: validateSiteLink },
                  ],
                },
                {
                  name: 'showLonger',
                  label: 'Show this slide longer',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: {
                    description:
                      'Shows this slide for 15 seconds instead of 6, for example for an announcement. Put it first so visitors see it when the page opens.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Registration deadline',
          fields: [
            {
              name: 'registrationNotice',
              type: 'group',
              admin: {
                description:
                  'A notice on the homepage counting down to a deadline (D-133). It opens once per visit and then stays as a small button in the corner. It disappears by itself after the deadline.',
              },
              fields: [
                { name: 'enabled', label: 'Show the notice', type: 'checkbox', defaultValue: false },
                dayField('deadline', {
                  admin: { description: 'The last day, in Lagos time. The notice shows up to and including this day.' },
                  validate: requiredWhenEnabled('Enter the deadline.'),
                }),
                {
                  name: 'label',
                  type: 'text',
                  maxLength: 40,
                  defaultValue: 'Registration deadline',
                  admin: { description: 'The notice’s small heading, also on the corner button.' },
                  validate: requiredWhenEnabled('Enter the heading.'),
                },
                {
                  name: 'text',
                  type: 'textarea',
                  maxLength: 300,
                  admin: { description: 'For example who must register, by when, and what happens after.' },
                  validate: requiredWhenEnabled('Enter the text.'),
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'actionLabel',
                      label: 'Button text',
                      type: 'text',
                      maxLength: 40,
                      defaultValue: 'Register now',
                      validate: requiredWhenEnabled('Enter the button text.'),
                    },
                    {
                      name: 'actionLink',
                      label: 'Button link',
                      type: 'text',
                      validate: (value: unknown, options: { siblingData: unknown }) => {
                        const required = requiredWhenEnabled('Enter the button link.')(value, options)
                        if (required !== true) return required
                        return value === undefined || value === null || value === '' ? true : validateSiteLink(value)
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}

/** The highlighted ending must be the headline's last words, or the headline would show twice. */
export function validateHeadlineHighlight(value: unknown, { siblingData }: { siblingData: unknown }): string | true {
  if (value === undefined || value === null || value === '') return true
  const headline = (siblingData as { headline?: unknown } | undefined)?.headline
  if (typeof value !== 'string' || typeof headline !== 'string') return true
  const ending = value.trim()
  return headline.trim().endsWith(ending) && ending.length < headline.trim().length
    ? true
    : 'Copy the last words of the headline exactly, not the whole headline.'
}

/** A registration notice field that must be filled in while the notice is switched on. */
function requiredWhenEnabled(message: string) {
  return (value: unknown, { siblingData }: { siblingData: unknown }): string | true => {
    const enabled = (siblingData as { enabled?: unknown } | undefined)?.enabled === true
    return !enabled || (typeof value === 'string' ? value.trim() !== '' : value !== undefined && value !== null) ? true : message
  }
}
