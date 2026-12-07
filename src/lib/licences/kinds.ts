// The choices on a licencee's authorisations (D-108), as plain data with no imports, so the CMS
// config and the public pages share one list.

export const AUTHORISATION_KINDS = [
  { value: 'licence', label: 'Licence' },
  { value: 'permit', label: 'Permit' },
  { value: 'registration', label: 'Registration' },
] as const

export const ISSUERS = [
  { value: 'ogserc', label: 'OGSERC' },
  // Licences, permits and registrations NERC issued before the transfer stay valid (Order 001).
  { value: 'nerc', label: 'NERC' },
] as const

export const AUTHORISATION_STATUSES = [
  { value: 'current', label: 'Current' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
] as const

export type AuthorisationKind = (typeof AUTHORISATION_KINDS)[number]['value']
export type Issuer = (typeof ISSUERS)[number]['value']
export type AuthorisationStatus = (typeof AUTHORISATION_STATUSES)[number]['value']

const labelOf = (list: readonly { value: string; label: string }[], value: string) => list.find((item) => item.value === value)?.label ?? value

export const kindLabel = (kind: AuthorisationKind) => labelOf(AUTHORISATION_KINDS, kind)
export const issuerLabel = (issuer: Issuer) => labelOf(ISSUERS, issuer)
export const statusLabel = (status: AuthorisationStatus) => labelOf(AUTHORISATION_STATUSES, status)
