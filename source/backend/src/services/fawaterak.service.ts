/**
 * Fawaterak (Fawry, Vodafone Cash, cards) — tenant-scoped credentials from platformSetting.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

const FAWATERAK_BASE = process.env.FAWATERAK_API_BASE || 'https://app.fawaterk.com/api/v2';

export type FawaterakPaymentMethod = 'fawry' | 'vodafone_cash' | 'card';

async function getFawaterakConfig(): Promise<{
  apiKey: string;
  enabled: boolean;
} | null> {
  const tenantId = getTenantId();
  const keys = ['fawaterak_enabled', 'fawaterak_api_key'];
  const settings = await prisma.platformSetting.findMany({
    where: { key: { in: keys }, ...(tenantId ? { tenantId } : { tenantId: null }) },
  });
  const map: Record<string, string> = {};
  for (const s of settings) map[s.key] = s.value;
  if (map.fawaterak_enabled !== 'true') return null;
  const apiKey = (map.fawaterak_api_key || '').trim();
  if (!apiKey) return null;
  return { apiKey, enabled: true };
}

function mapPaymentMethodId(method: FawaterakPaymentMethod): number {
  // Fawaterak payment method IDs — Fawry and mobile wallets vary by account; 2=Fawry, 4=Mobile wallets common staging IDs
  if (method === 'fawry') return 2;
  if (method === 'vodafone_cash') return 4;
  return 1;
}

export async function createFawaterakInvoiceLink(input: {
  customer: { firstName: string; lastName: string; email: string; phone?: string };
  cartItems: Array<{ name: string; price: number; quantity: number }>;
  currency?: string;
  successUrl: string;
  failUrl: string;
  pendingUrl?: string;
  paymentMethod: FawaterakPaymentMethod;
}): Promise<{ url: string; invoiceId?: string }> {
  const config = await getFawaterakConfig();
  if (!config) throw new Error('Fawaterak is not configured for this tenant');

  const cartTotal = input.cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const body = {
    customer: {
      first_name: input.customer.firstName,
      last_name: input.customer.lastName || '.',
      email: input.customer.email,
      phone: input.customer.phone || '',
    },
    cartItems: input.cartItems.map((i) => ({
      name: i.name,
      price: String(i.price),
      quantity: String(i.quantity),
    })),
    cartTotal: String(cartTotal),
    currency: input.currency || 'EGP',
    redirectionUrls: {
      successUrl: input.successUrl,
      failUrl: input.failUrl,
      pendingUrl: input.pendingUrl || input.successUrl,
    },
    paymentMethodId: mapPaymentMethodId(input.paymentMethod),
  };

  const res = await fetch(`${FAWATERAK_BASE}/createInvoiceLink`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as {
    status?: string;
    message?: string;
    data?: { url?: string; invoice_id?: string; invoiceId?: string };
    url?: string;
  };

  if (!res.ok) {
    throw new Error(data.message || `Fawaterak error (${res.status})`);
  }

  const url = data.data?.url || data.url;
  if (!url) throw new Error(data.message || 'Fawaterak did not return a payment URL');

  return {
    url,
    invoiceId: data.data?.invoice_id || data.data?.invoiceId,
  };
}

export async function isFawaterakEnabled(): Promise<boolean> {
  const config = await getFawaterakConfig();
  return Boolean(config?.enabled);
}
