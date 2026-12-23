import { Resend } from "resend";

export interface ConsecutiveProviderFailureParams {
  provider: string;
  consecutiveFailures: number;
  errorMessage?: string | null;
  lastSuccessAt?: string | null;
}

const DEFAULT_FROM = "IceFinder System <alerts@icefinder.ca>";
const FALLBACK_FROM = "IceFinder System <onboarding@resend.dev>";
const ACTIONS_WORKFLOW_URL =
  "https://github.com/danrubinvfx/icefinder/actions/workflows/sync-ice.yml";

export function shouldNotifyConsecutiveFailure(consecutiveFailures: number): boolean {
  return (
    consecutiveFailures === 2 ||
    (consecutiveFailures > 2 && (consecutiveFailures - 2) % 4 === 0)
  );
}

/**
 * Dispatches an admin alert email via Resend when a provider fails twice in a row
 * (and every 4 consecutive failures thereafter: 2, 6, 10, ...).
 * Non-blocking: never throws or alters ingestion exit status.
 */
export async function notifyConsecutiveProviderFailure({
  provider,
  consecutiveFailures,
  errorMessage,
  lastSuccessAt,
}: ConsecutiveProviderFailureParams): Promise<{ sent: boolean; reason?: string }> {
  if (!shouldNotifyConsecutiveFailure(consecutiveFailures)) {
    return { sent: false, reason: "threshold_not_met" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(
      `[ProviderHealth] Missing RESEND_API_KEY — skipping alert for ${provider} (${consecutiveFailures}x consecutive failures).`,
    );
    return { sent: false, reason: "missing_api_key" };
  }

  const to = process.env.ADMIN_ALERT_EMAIL?.trim() || "danielrubin76@gmail.com";
  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
  const subject = `🚨 IceFinder Sync Alert: ${provider} failed ${consecutiveFailures}x in a row`;
  const truncatedError = (errorMessage || "Unknown provider failure (0 sessions / request failed)").slice(
    0,
    1500,
  );
  const lastSuccessLabel = lastSuccessAt || "No recorded successful sync";

  const text = [
    `IceFinder Sync Alert: ${provider} failed ${consecutiveFailures}x in a row`,
    "",
    `Provider: ${provider}`,
    `Consecutive Failures: ${consecutiveFailures}`,
    `Last Successful Sync: ${lastSuccessLabel}`,
    "",
    "Error Details:",
    truncatedError,
    "",
    `GitHub Actions Workflow Runs: ${ACTIONS_WORKFLOW_URL}`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="margin-top: 0; color: #b91c1c;">🚨 IceFinder Sync Alert</h2>
      <p style="font-size: 14px; color: #334155;">
        Provider <strong>${provider}</strong> has failed <strong>${consecutiveFailures}x</strong> consecutively during scheduled ingestion.
      </p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
        <tr>
          <td style="padding: 8px 0; font-weight: 700; color: #64748b; width: 170px;">Provider</td>
          <td style="padding: 8px 0;"><code>${provider}</code></td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: 700; color: #64748b;">Consecutive Failures</td>
          <td style="padding: 8px 0; color: #b91c1c; font-weight: 700;">${consecutiveFailures}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: 700; color: #64748b;">Last Successful Sync</td>
          <td style="padding: 8px 0;">${lastSuccessLabel}</td>
        </tr>
      </table>
      <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px; margin: 16px 0;">
        <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; color: #991b1b; text-transform: uppercase;">Error Details</p>
        <pre style="margin: 0; white-space: pre-wrap; word-break: break-word; font-size: 12px; color: #7f1d1d;">${truncatedError}</pre>
      </div>
      <p style="margin-top: 20px;">
        <a href="${ACTIONS_WORKFLOW_URL}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; padding: 10px 16px; border-radius: 8px;">
          View GitHub Actions Workflow Runs →
        </a>
      </p>
    </div>
  `;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      subject,
      text,
      html,
    });

    if (error) {
      console.error(`[ProviderHealth] Resend error (${from}):`, error);
      if (from !== FALLBACK_FROM) {
        const fallback = await resend.emails.send({
          from: FALLBACK_FROM,
          to,
          subject,
          text,
          html,
        });
        if (fallback.error) {
          console.error("[ProviderHealth] Resend fallback error:", fallback.error);
          return { sent: false, reason: fallback.error.message };
        }
        return { sent: true };
      }
      return { sent: false, reason: error.message };
    }

    return { sent: true };
  } catch (err) {
    console.error("[ProviderHealth] Failed to send alert email (non-blocking):", err);
    return { sent: false, reason: err instanceof Error ? err.message : String(err) };
  }
}
