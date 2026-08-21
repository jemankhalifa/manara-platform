import { execFile } from 'child_process';

const SSL_SCRIPT =
  process.env.TENANT_SAN_SSL_SCRIPT || '/usr/local/bin/renew-tenant-san-ssl.sh';
const SSL_TIMEOUT_MS = Number(process.env.TENANT_SAN_SSL_TIMEOUT_MS || 300_000);

/**
 * Re-issue the tenant SAN certificate in the background after a new subdomain is active.
 * Failures are logged only; tenant operations must not depend on SSL success.
 */
export function scheduleTenantSubdomainSslRenewal(
  reason: string,
  subdomain?: string,
): void {
  const label = subdomain ? `${subdomain}.${process.env.BASE_DOMAIN || 'e.anmka.com'}` : 'all tenants';
  console.log(`[TenantSSL] Scheduling SAN renewal (${reason}) for ${label}`);

  execFile(SSL_SCRIPT, ['--json'], { timeout: SSL_TIMEOUT_MS }, (error, stdout, stderr) => {
    if (error) {
      console.error(`[TenantSSL] Renewal failed (${reason}):`, error.message);
      if (stderr) console.error('[TenantSSL] stderr:', stderr.trim());
      return;
    }

    const output = stdout?.trim();
    if (output) {
      try {
        const result = JSON.parse(output) as { success?: boolean; skipped?: boolean };
        console.log(`[TenantSSL] Renewal finished (${reason}):`, result);
      } catch {
        console.log(`[TenantSSL] Renewal finished (${reason}):`, output.slice(0, 500));
      }
    }
  });
}
