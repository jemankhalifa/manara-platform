export interface ManualInstapayEntry {
  account: string
  label: string
}

export interface ManualVodafoneEntry {
  number: string
  label: string
}

export interface ManualBankEntry {
  bankName: string
  accountName: string
  iban: string
  instructions: string
}

export interface ManualPaymentAdminState {
  instapayEnabled: boolean
  instapayAccounts: ManualInstapayEntry[]
  vodafoneEnabled: boolean
  vodafoneNumbers: ManualVodafoneEntry[]
  bankEnabled: boolean
  bankAccounts: ManualBankEntry[]
}

export const EMPTY_MANUAL_PAYMENT_STATE: ManualPaymentAdminState = {
  instapayEnabled: false,
  instapayAccounts: [{ account: "", label: "" }],
  vodafoneEnabled: false,
  vodafoneNumbers: [{ number: "", label: "" }],
  bankEnabled: false,
  bankAccounts: [{ bankName: "", accountName: "", iban: "", instructions: "" }],
}

export type PublicManualPaymentMethod = {
  key: "instapay" | "vodafone_cash" | "bank_transfer"
  instapayAccounts?: ManualInstapayEntry[]
  vodafoneNumbers?: ManualVodafoneEntry[]
  bankAccounts?: ManualBankEntry[]
}

function normalizeInstapayAccounts(raw: unknown): ManualInstapayEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .map((row) => ({
        account: String((row as ManualInstapayEntry)?.account ?? "").trim(),
        label: String((row as ManualInstapayEntry)?.label ?? "").trim(),
      }))
      .filter((row) => row.account.length > 0)
  }
  const legacy = raw as { account?: string; label?: string } | undefined
  if (legacy?.account?.trim()) {
    return [{ account: legacy.account.trim(), label: String(legacy.label ?? "").trim() }]
  }
  return []
}

function normalizeVodafoneNumbers(raw: unknown): ManualVodafoneEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .map((row) => ({
        number: String((row as ManualVodafoneEntry)?.number ?? "").trim(),
        label: String((row as ManualVodafoneEntry)?.label ?? "").trim(),
      }))
      .filter((row) => row.number.length > 0)
  }
  const legacy = raw as { number?: string; label?: string } | undefined
  if (legacy?.number?.trim()) {
    return [{ number: legacy.number.trim(), label: String(legacy.label ?? "").trim() }]
  }
  return []
}

function normalizeBankAccounts(raw: unknown): ManualBankEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .map((row) => ({
        bankName: String((row as ManualBankEntry)?.bankName ?? "").trim(),
        accountName: String((row as ManualBankEntry)?.accountName ?? "").trim(),
        iban: String((row as ManualBankEntry)?.iban ?? "").trim(),
        instructions: String((row as ManualBankEntry)?.instructions ?? "").trim(),
      }))
      .filter((row) => row.bankName && row.accountName && row.iban)
  }
  const legacy = raw as ManualBankEntry | undefined
  if (legacy?.bankName?.trim() && legacy?.accountName?.trim() && legacy?.iban?.trim()) {
    return [
      {
        bankName: legacy.bankName.trim(),
        accountName: legacy.accountName.trim(),
        iban: legacy.iban.trim(),
        instructions: String(legacy.instructions ?? "").trim(),
      },
    ]
  }
  return []
}

export function parseManualPaymentAdminState(raw: string | null | undefined): ManualPaymentAdminState {
  if (!raw?.trim()) return { ...EMPTY_MANUAL_PAYMENT_STATE }
  try {
    const cfg = JSON.parse(raw) as Record<string, Record<string, unknown>>
    const ip = cfg.instapay ?? {}
    const vf = cfg.vodafone_cash ?? {}
    const bt = cfg.bank_transfer ?? {}
    const instapayAccounts = normalizeInstapayAccounts(ip.accounts ?? ip)
    const vodafoneNumbers = normalizeVodafoneNumbers(vf.numbers ?? vf)
    const bankAccounts = normalizeBankAccounts(bt.accounts ?? bt)
    return {
      instapayEnabled: ip.enabled === true,
      instapayAccounts: instapayAccounts.length > 0 ? instapayAccounts : [{ account: "", label: "" }],
      vodafoneEnabled: vf.enabled === true,
      vodafoneNumbers: vodafoneNumbers.length > 0 ? vodafoneNumbers : [{ number: "", label: "" }],
      bankEnabled: bt.enabled === true,
      bankAccounts:
        bankAccounts.length > 0
          ? bankAccounts
          : [{ bankName: "", accountName: "", iban: "", instructions: "" }],
    }
  } catch {
    return { ...EMPTY_MANUAL_PAYMENT_STATE }
  }
}

export function serializeManualPaymentConfig(state: ManualPaymentAdminState): string {
  const instapayAccounts = state.instapayAccounts
    .map((row) => ({ account: row.account.trim(), label: row.label.trim() }))
    .filter((row) => row.account.length > 0)
  const vodafoneNumbers = state.vodafoneNumbers
    .map((row) => ({ number: row.number.trim(), label: row.label.trim() }))
    .filter((row) => row.number.length > 0)
  const bankAccounts = state.bankAccounts
    .map((row) => ({
      bankName: row.bankName.trim(),
      accountName: row.accountName.trim(),
      iban: row.iban.trim(),
      instructions: row.instructions.trim(),
    }))
    .filter((row) => row.bankName && row.accountName && row.iban)

  return JSON.stringify({
    instapay: { enabled: state.instapayEnabled, accounts: instapayAccounts },
    vodafone_cash: { enabled: state.vodafoneEnabled, numbers: vodafoneNumbers },
    bank_transfer: { enabled: state.bankEnabled, accounts: bankAccounts },
  })
}

export function publicManualMethodsFromConfig(raw: string | null | undefined): PublicManualPaymentMethod[] {
  const state = parseManualPaymentAdminState(raw)
  const methods: PublicManualPaymentMethod[] = []

  const instapayAccounts = state.instapayAccounts.filter((row) => row.account.trim())
  if (state.instapayEnabled && instapayAccounts.length > 0) {
    methods.push({ key: "instapay", instapayAccounts })
  }

  const vodafoneNumbers = state.vodafoneNumbers.filter((row) => row.number.trim())
  if (state.vodafoneEnabled && vodafoneNumbers.length > 0) {
    methods.push({ key: "vodafone_cash", vodafoneNumbers })
  }

  const bankAccounts = state.bankAccounts.filter(
    (row) => row.bankName.trim() && row.accountName.trim() && row.iban.trim()
  )
  if (state.bankEnabled && bankAccounts.length > 0) {
    methods.push({ key: "bank_transfer", bankAccounts })
  }

  return methods
}
