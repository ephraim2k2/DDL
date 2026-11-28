import type { AdminDonation } from "@/components/admin/adminMockData";

const RESEND_API_URL = "https://api.resend.com/emails";

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatAmount(donation: AdminDonation): string {
  return donation.currency === "NGN"
    ? `₦${donation.amount.toLocaleString()}`
    : `$${donation.amount.toLocaleString()}`;
}

export function buildReceiptEmailContent(donation: AdminDonation): {
  subject: string;
  text: string;
  html: string;
} {
  const amount = formatAmount(donation);
  const safeName = escapeHtml(donation.donorName);
  const safeProject = escapeHtml(donation.projectTitle);
  const safeRef = escapeHtml(donation.id);
  const safeDate = escapeHtml(donation.date);
  const safeChannel = escapeHtml(donation.channel);
  const safeStatus = escapeHtml(donation.status);

  const subject = `Thank you for your ${amount} gift — Daughters of Divine Love (${donation.id})`;

  const text = [
    `Dear ${donation.donorName},`,
    "",
    `Thank you for your generous gift of ${amount} toward "${donation.projectTitle}" with the Daughters of Divine Love Development Office, Nigeria.`,
    "",
    "Official Donation Receipt",
    `Reference: ${donation.id}`,
    `Date: ${donation.date}`,
    `Amount: ${amount}`,
    `Payment Channel: ${donation.channel}`,
    `Designated Project: ${donation.projectTitle}`,
    `Status: ${donation.status}`,
    "",
    "Your kindness helps sustain our schools, clinics, clean water outreach, and care for vulnerable families. May God bless you abundantly.",
    "",
    "With gratitude,",
    "Daughters of Divine Love Development Office",
    "P.O. Box 546, Abakpa, Enugu, Nigeria",
    "ddldevoff@gmail.com",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111214;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F7FA;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #DCE3EC;">
          <tr>
            <td style="background-color:#004080;padding:28px 32px;border-bottom:4px solid #2DB5E8;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#93C5FD;">
                Daughters of Divine Love · Nigeria
              </p>
              <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;font-weight:700;color:#FFFFFF;">
                Official Donation Receipt
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#111214;">
                Dear <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">
                Thank you for your generous gift of <strong>${escapeHtml(amount)}</strong> toward
                <strong>${safeProject}</strong>. Every contribution directly supports our Sisters&apos; apostolic works in education, healthcare, clean water, and community care.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;border-bottom:1px solid #E2E8F0;">
                    <span style="font-size:12px;color:#64748B;">Reference</span><br />
                    <strong style="font-size:14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#0F172A;">${safeRef}</strong>
                  </td>
                  <td style="padding:16px 20px;border-bottom:1px solid #E2E8F0;" align="right">
                    <span style="font-size:12px;color:#64748B;">Date</span><br />
                    <strong style="font-size:14px;color:#0F172A;">${safeDate}</strong>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 20px;border-bottom:1px solid #E2E8F0;">
                    <span style="font-size:12px;color:#64748B;">Amount</span><br />
                    <strong style="font-size:18px;color:#004080;">${escapeHtml(amount)}</strong>
                  </td>
                  <td style="padding:16px 20px;border-bottom:1px solid #E2E8F0;" align="right">
                    <span style="font-size:12px;color:#64748B;">Status</span><br />
                    <strong style="font-size:13px;color:#15803D;">${safeStatus}</strong>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:16px 20px;border-bottom:1px solid #E2E8F0;">
                    <span style="font-size:12px;color:#64748B;">Designated Project</span><br />
                    <strong style="font-size:14px;color:#0F172A;">${safeProject}</strong>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:16px 20px;">
                    <span style="font-size:12px;color:#64748B;">Payment Channel</span><br />
                    <strong style="font-size:14px;color:#0F172A;">${safeChannel}</strong>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#475569;font-style:italic;">
                &ldquo;Generous Loving Response to Divine Love Incarnate.&rdquo;
              </p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#334155;">
                May God bless you abundantly for partnering with us.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8FAFC;padding:20px 32px;border-top:1px solid #E2E8F0;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748B;">
                <strong style="color:#0F172A;">Daughters of Divine Love Development Office</strong><br />
                P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria · ddldevoff@gmail.com
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

export async function sendDonationReceiptEmail(
  donation: AdminDonation
): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, error: "RESEND_API_KEY is not configured." };
  }

  const to = donation.donorEmail?.trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { sent: false, error: "Donor email address is missing or invalid." };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Daughters of Divine Love <onboarding@resend.dev>";
  const replyTo = process.env.ADMIN_EMAIL?.trim() || "ddldevoff@gmail.com";
  const { subject, text, html } = buildReceiptEmailContent(donation);

  try {
    const res = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: replyTo,
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      return {
        sent: false,
        error: `Resend API error (${res.status})${errBody ? `: ${errBody.slice(0, 180)}` : ""}`,
      };
    }

    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error ? err.message : "Failed to connect to Resend.",
    };
  }
}
