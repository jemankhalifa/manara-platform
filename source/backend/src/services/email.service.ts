/**
 * Email service — SMTP via per-tenant platform settings (tenant rows override global).
 */
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import prisma from '../config/database';

const transporterCache = new Map<string, Transporter>();

async function loadEmailConfig(tenantId: string | null): Promise<Record<string, string>> {
  const [globalRows, tenantRows] = await Promise.all([
    prisma.platformSetting.findMany({ where: { group: 'email', tenantId: null } }),
    tenantId
      ? prisma.platformSetting.findMany({ where: { group: 'email', tenantId } })
      : Promise.resolve([]),
  ]);
  const config: Record<string, string> = {};
  for (const s of globalRows) config[s.key] = s.value;
  for (const s of tenantRows) config[s.key] = s.value;
  return config;
}

async function getTransporterForTenant(tenantId: string | null): Promise<Transporter | null> {
  const config = await loadEmailConfig(tenantId);
  const host = config.smtp_host?.trim();
  const port = parseInt(config.smtp_port || '587', 10);
  const user = config.smtp_username?.trim();
  const pass = config.smtp_password?.trim();
  const from = config.from_email?.trim();

  if (!host || !user || !pass || !from) {
    return null;
  }

  const cacheKey = `${tenantId || 'global'}:${host}:${port}:${user}:${from}`;
  const cached = transporterCache.get(cacheKey);
  if (cached) return cached;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    transporterCache.set(cacheKey, transporter);
    return transporter;
  } catch {
    return null;
  }
}

export async function sendTenantEmail(
  tenantId: string,
  options: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
    from?: string;
  },
): Promise<{ sent: boolean; error?: string }> {
  const transporter = await getTransporterForTenant(tenantId);
  if (!transporter) {
    return { sent: false, error: 'Email not configured for this tenant.' };
  }

  const config = await loadEmailConfig(tenantId);
  const fromEmail = options.from || config.from_email || 'noreply@platform.com';

  try {
    await transporter.sendMail({
      from: fromEmail,
      to: options.to,
      subject: options.subject,
      text: options.text || '',
      html: options.html || options.text || '',
    });
    return { sent: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return { sent: false, error: msg };
  }
}

/** Global email (tenantId null settings only). */
export async function sendEmail(options: {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  from?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const transporter = await getTransporterForTenant(null);
  if (!transporter) {
    return { sent: false, error: 'Email not configured. Set SMTP in admin settings.' };
  }

  const config = await loadEmailConfig(null);
  const fromEmail = options.from || config.from_email || 'noreply@platform.com';

  try {
    await transporter.sendMail({
      from: fromEmail,
      to: options.to,
      subject: options.subject,
      text: options.text || '',
      html: options.html || options.text || '',
    });
    return { sent: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return { sent: false, error: msg };
  }
}

export function clearEmailCache() {
  transporterCache.clear();
}
