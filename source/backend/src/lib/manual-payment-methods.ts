import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export type ManualPaymentMethodKey = 'instapay' | 'vodafone_cash' | 'bank_transfer';

export interface ManualInstapayEntry {
  account: string;
  label: string;
}

export interface ManualVodafoneEntry {
  number: string;
  label: string;
}

export interface ManualBankEntry {
  bankName: string;
  accountName: string;
  iban: string;
  instructions: string;
}

export interface ManualInstapayConfig {
  enabled: boolean;
  accounts: ManualInstapayEntry[];
}

export interface ManualVodafoneCashConfig {
  enabled: boolean;
  numbers: ManualVodafoneEntry[];
}

export interface ManualBankTransferConfig {
  enabled: boolean;
  accounts: ManualBankEntry[];
}

export interface ManualPaymentConfig {
  instapay: ManualInstapayConfig;
  vodafone_cash: ManualVodafoneCashConfig;
  bank_transfer: ManualBankTransferConfig;
}

export const DEFAULT_MANUAL_PAYMENT_CONFIG: ManualPaymentConfig = {
  instapay: { enabled: false, accounts: [] },
  vodafone_cash: { enabled: false, numbers: [] },
  bank_transfer: { enabled: false, accounts: [] },
};

const DEFAULT_FEATURES: Record<string, boolean> = {
  manual_payment_methods: false,
};

function parseFeatures(raw: string | null | undefined): Record<string, boolean> {
  if (!raw) return { ...DEFAULT_FEATURES };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return { ...DEFAULT_FEATURES, ...(parsed as Record<string, boolean>) };
  } catch {
    return { ...DEFAULT_FEATURES };
  }
}

function normalizeInstapayAccounts(raw: unknown): ManualInstapayEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .map((row) => ({
        account: String((row as ManualInstapayEntry)?.account ?? '').trim(),
        label: String((row as ManualInstapayEntry)?.label ?? '').trim(),
      }))
      .filter((row) => row.account.length > 0);
  }
  const legacy = raw as { account?: string; label?: string } | undefined;
  if (legacy?.account?.trim()) {
    return [{ account: legacy.account.trim(), label: String(legacy.label ?? '').trim() }];
  }
  return [];
}

function normalizeVodafoneNumbers(raw: unknown): ManualVodafoneEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .map((row) => ({
        number: String((row as ManualVodafoneEntry)?.number ?? '').trim(),
        label: String((row as ManualVodafoneEntry)?.label ?? '').trim(),
      }))
      .filter((row) => row.number.length > 0);
  }
  const legacy = raw as { number?: string; label?: string } | undefined;
  if (legacy?.number?.trim()) {
    return [{ number: legacy.number.trim(), label: String(legacy.label ?? '').trim() }];
  }
  return [];
}

function normalizeBankAccounts(raw: unknown): ManualBankEntry[] {
  if (Array.isArray(raw)) {
    return raw
      .map((row) => ({
        bankName: String((row as ManualBankEntry)?.bankName ?? '').trim(),
        accountName: String((row as ManualBankEntry)?.accountName ?? '').trim(),
        iban: String((row as ManualBankEntry)?.iban ?? '').trim(),
        instructions: String((row as ManualBankEntry)?.instructions ?? '').trim(),
      }))
      .filter((row) => row.bankName && row.accountName && row.iban);
  }
  const legacy = raw as ManualBankEntry | undefined;
  if (legacy?.bankName?.trim() && legacy?.accountName?.trim() && legacy?.iban?.trim()) {
    return [
      {
        bankName: legacy.bankName.trim(),
        accountName: legacy.accountName.trim(),
        iban: legacy.iban.trim(),
        instructions: String(legacy.instructions ?? '').trim(),
      },
    ];
  }
  return [];
}

export function parseManualPaymentConfig(raw: string | null | undefined): ManualPaymentConfig {
  if (!raw?.trim()) return { ...DEFAULT_MANUAL_PAYMENT_CONFIG };
  try {
    const parsed = JSON.parse(raw) as Partial<{
      instapay: Record<string, unknown>;
      vodafone_cash: Record<string, unknown>;
      bank_transfer: Record<string, unknown>;
    }>;
    const ip = parsed.instapay ?? {};
    const vf = parsed.vodafone_cash ?? {};
    const bt = parsed.bank_transfer ?? {};
    return {
      instapay: {
        enabled: ip.enabled === true,
        accounts: normalizeInstapayAccounts(ip.accounts ?? ip),
      },
      vodafone_cash: {
        enabled: vf.enabled === true,
        numbers: normalizeVodafoneNumbers(vf.numbers ?? vf),
      },
      bank_transfer: {
        enabled: bt.enabled === true,
        accounts: normalizeBankAccounts(bt.accounts ?? bt),
      },
    };
  } catch {
    return { ...DEFAULT_MANUAL_PAYMENT_CONFIG };
  }
}

export function isManualPaymentMethodConfigured(
  key: ManualPaymentMethodKey,
  config: ManualPaymentConfig
): boolean {
  if (key === 'instapay') {
    return config.instapay.enabled && config.instapay.accounts.length > 0;
  }
  if (key === 'vodafone_cash') {
    return config.vodafone_cash.enabled && config.vodafone_cash.numbers.length > 0;
  }
  if (key === 'bank_transfer') {
    return config.bank_transfer.enabled && config.bank_transfer.accounts.length > 0;
  }
  return false;
}

export async function isManualPaymentMethodsFeatureEnabled(
  tenantId?: string | null
): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return false;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  const features = parseFeatures(tenant?.features ?? null);
  return features.manual_payment_methods === true;
}

export async function getManualPaymentConfigForTenant(
  tenantId?: string | null
): Promise<{ featureEnabled: boolean; config: ManualPaymentConfig }> {
  const id = tenantId ?? getTenantId();
  if (!id) {
    return { featureEnabled: false, config: { ...DEFAULT_MANUAL_PAYMENT_CONFIG } };
  }

  const [tenant, setting] = await Promise.all([
    prisma.tenant.findUnique({
      where: { id },
      select: { features: true },
    }),
    prisma.platformSetting.findFirst({
      where: { tenantId: id, key: 'manual_payment_config' },
      select: { value: true },
    }),
  ]);

  const features = parseFeatures(tenant?.features ?? null);
  const featureEnabled = features.manual_payment_methods === true;
  const config = parseManualPaymentConfig(setting?.value ?? null);

  return { featureEnabled, config };
}

export type PublicManualPaymentMethod = {
  key: ManualPaymentMethodKey;
  instapayAccounts?: ManualInstapayEntry[];
  vodafoneNumbers?: ManualVodafoneEntry[];
  bankAccounts?: ManualBankEntry[];
};

export async function getPublicManualPaymentMethods(
  tenantId?: string | null
): Promise<PublicManualPaymentMethod[]> {
  const { featureEnabled, config } = await getManualPaymentConfigForTenant(tenantId);
  if (!featureEnabled) return [];

  const methods: PublicManualPaymentMethod[] = [];

  if (isManualPaymentMethodConfigured('instapay', config)) {
    methods.push({ key: 'instapay', instapayAccounts: config.instapay.accounts });
  }
  if (isManualPaymentMethodConfigured('vodafone_cash', config)) {
    methods.push({ key: 'vodafone_cash', vodafoneNumbers: config.vodafone_cash.numbers });
  }
  if (isManualPaymentMethodConfigured('bank_transfer', config)) {
    methods.push({ key: 'bank_transfer', bankAccounts: config.bank_transfer.accounts });
  }

  return methods;
}

export function buildPaymentRequestNotes(
  base: Record<string, unknown>,
  paymentMethod?: ManualPaymentMethodKey,
  referenceCode?: string,
  receiptUrl?: string
): string | undefined {
  const payload: Record<string, unknown> = { ...base };
  if (paymentMethod) payload.paymentMethod = paymentMethod;
  if (referenceCode?.trim()) payload.referenceCode = referenceCode.trim();
  if (receiptUrl?.trim()) payload.receiptUrl = receiptUrl.trim();
  if (Object.keys(payload).length === 0) return undefined;
  return JSON.stringify(payload);
}
