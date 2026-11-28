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
<body style="margin:0;padding:0;background-color:#F3F4F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#111827;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3F4F6;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E5E7EB;">
          <!-- Top Brand Bar -->
          <tr>
            <td style="background-color:#002B5C;padding:28px 36px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7DD3FC;">
                      Daughters of Divine Love · Nigeria
                    </p>
                    <h1 style="margin:6px 0 0;font-size:21px;line-height:1.3;font-weight:700;color:#FFFFFF;letter-spacing:-0.01em;">
                      Official Donation Receipt
                    </h1>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#0F4C81;border:1px solid #2DB5E8;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#E0F2FE;">
                      ${safeStatus}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Amount Hero Strip -->
          <tr>
            <td style="background-color:#F8FAFC;padding:24px 36px;border-bottom:1px solid #E5E7EB;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748B;">
                      Total Contribution Received
                    </p>
                    <p style="margin:6px 0 0;font-size:32px;line-height:1.15;font-weight:800;color:#002B5C;letter-spacing:-0.02em;">
                      ${escapeHtml(amount)}
                    </p>
                  </td>
                  <td align="right" valign="bottom">
                    <p style="margin:0;font-size:12px;color:#64748B;">Receipt Date</p>
                    <p style="margin:3px 0 0;font-size:14px;font-weight:600;color:#0F172A;">
                      ${safeDate}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body & Receipt Table -->
          <tr>
            <td style="padding:32px 36px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#111827;">
                Dear <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#374151;">
                Thank you for your generous gift toward <strong>${safeProject}</strong>.
                Your kindness directly sustains our Sisters&apos; apostolic mission in education, healthcare, clean water, and care for vulnerable families.
              </p>

              <!-- Line-item Summary -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #E5E7EB;border-bottom:1px solid #E5E7EB;margin-bottom:24px;">
                <tr>
                  <td style="padding:12px 0;font-size:13px;color:#6B7280;border-bottom:1px solid #F3F4F6;">
                    Receipt Reference
                  </td>
                  <td align="right" style="padding:12px 0;font-size:13px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;color:#111827;border-bottom:1px solid #F3F4F6;">
                    ${safeRef}
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;font-size:13px;color:#6B7280;border-bottom:1px solid #F3F4F6;">
                    Designated Ministry
                  </td>
                  <td align="right" style="padding:12px 0;font-size:13px;font-weight:600;color:#111827;border-bottom:1px solid #F3F4F6;max-width:300px;">
                    ${safeProject}
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;font-size:13px;color:#6B7280;border-bottom:1px solid #F3F4F6;">
                    Payment Method
                  </td>
                  <td align="right" style="padding:12px 0;font-size:13px;font-weight:600;color:#111827;border-bottom:1px solid #F3F4F6;">
                    ${safeChannel}
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;font-size:13px;color:#6B7280;">
                    Donor Email
                  </td>
                  <td align="right" style="padding:12px 0;font-size:13px;font-weight:500;color:#374151;">
                    ${escapeHtml(donation.donorEmail)}
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#374151;">
                Please keep this email as your official record of contribution. May God bless you abundantly for your generosity.
              </p>
              <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#6B7280;font-style:italic;">
                &ldquo;Generous Loving Response to Divine Love Incarnate.&rdquo;
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;padding:22px 36px;border-top:1px solid #E5E7EB;">
              <p style="margin:0;font-size:12px;line-height:1.65;color:#64748B;">
                <strong style="color:#0F172A;">Daughters of Divine Love · Development Office</strong><br />
                P.O. Box 546, Abakpa, Enugu, Enugu State, Nigeria<br />
                Questions? Reply to this email or write to <span style="color:#004080;font-weight:600;">ddldevoff@gmail.com</span>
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
