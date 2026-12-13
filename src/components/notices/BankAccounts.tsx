import type { ReactNode } from 'react'

/** A bank account as a notice prints it (Announcements' payment details, D-096). */
export type BankAccount = { accountName: string; accountNumber: string; bank: string; description: string; amount: string }

/**
 * OGSERC's bank accounts for registration fees, one card per account (a five-column table does not
 * fit a 360px phone). Name, number and bank are bold so they are hard to miss (owner, 2026-11-02).
 */
export function BankAccounts({ accounts }: { accounts: BankAccount[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {accounts.map((account) => (
        <li
          key={account.accountNumber}
          className="rounded-2xl rounded-br-sm border border-edge border-l-4 border-l-gold-400 bg-surface p-5 text-body"
        >
          <dl className="space-y-3">
            <Row label="Account name">
              <span className="font-bold text-heading">{account.accountName}</span>
            </Row>
            <Row label="Account number">
              <span className="text-2xl font-bold tracking-wider text-heading tabular-nums">
                {account.accountNumber}
              </span>
            </Row>
            <Row label="Bank">
              <span className="text-lg font-bold text-heading">{account.bank}</span>
            </Row>
            <Row label="Payment description">{account.description}</Row>
            <Row label="Amount">{account.amount}</Row>
          </dl>
        </li>
      ))}
    </ul>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  )
}
