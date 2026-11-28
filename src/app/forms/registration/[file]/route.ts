import { FORMS_PATH, findDocument } from '@/lib/documents/store'

// The registration forms were served from public/forms/registration/ until they moved into the CMS
// (D-103). Those addresses were shared in emails, letters and the public notice, so each one now
// redirects to its form's current file, wherever storage keeps it (and to a replacement file if
// staff upload one). Only these eleven addresses exist; anything else is a 404.

const OLD_FILES: Record<string, string> = {
  'OGSERC_Form_REG-01A_Successor_Distribution_Company.docx': 'reg-01a',
  'OGSERC_Form_REG-01B_Integrated_Utility.docx': 'reg-01b',
  'OGSERC_Form_REG-01C_Generation_10MW_and_above.docx': 'reg-01c',
  'OGSERC_Form_REG-01D_Generation_1MW_to_below_10MW.docx': 'reg-01d',
  'OGSERC_Form_REG-01E_Mini-Grid.docx': 'reg-01e',
  'OGSERC_Form_REG-01F_Other_Distribution_Trading_Bulk_Supply.docx': 'reg-01f',
  'OGSERC_Form_REG-01G_Private_Estate_Industrial_Park_Networks.docx': 'reg-01g',
  'OGSERC_Form_REG-01H_Metering_Service_Providers.docx': 'reg-01h',
  'OGSERC_Form_REG-01I_Own-Use_Generation_Notification.docx': 'reg-01i',
  'OGSERC_Form_REG-01J_Franchisees_and_Sub-Franchisees.docx': 'reg-01j',
  'OGSERC_Form_REG-01K_Other_Activities_below_1MW.docx': 'reg-01k',
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const slug = Object.hasOwn(OLD_FILES, file) ? OLD_FILES[file] : undefined
  const form = slug ? await findDocument(FORMS_PATH, slug) : undefined
  if (!form) return new Response('Not found', { status: 404 })
  // A relative address, so it works behind any proxy or host name.
  return new Response(null, { status: 308, headers: { Location: form.file.href } })
}
