import type { AdminDonation } from "@/components/admin/adminMockData";

const GRAPH_API_VERSION = "v21.0";

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() &&
      process.env.WHATSAPP_ACCESS_TOKEN?.trim()
  );
}

export function normalizeWhatsAppPhone(rawPhone?: string): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `234${digits.slice(1)}`;
  }
  return digits.length >= 10 ? digits : null;
}

export function formatReceiptText(d: AdminDonation): string {
  const formattedAmt =
    d.currency === "NGN"
      ? `₦${d.amount.toLocaleString()}`
      : `$${d.amount.toLocaleString()}`;
  return (
    `Thank you, ${d.donorName}, for your generous donation of ${formattedAmt} ` +
    `toward "${d.projectTitle}" with the Daughters of Divine Love (Nigeria).\n\n` +
    `Reference: ${d.id}\nDate: ${d.date}\nStatus: ${d.status}\n\n` +
    `May God bless you abundantly.`
  );
}

export async function sendWhatsAppReceipt(
  donation: AdminDonation
): Promise<{ sent: boolean; error?: string }> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  if (!phoneNumberId || !accessToken) {
    return { sent: false, error: "WhatsApp Cloud API credentials are not configured." };
  }

  const to = normalizeWhatsAppPhone(donation.donorPhone);
  if (!to) {
    return { sent: false, error: "Donor phone number is missing or invalid." };
  }

  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en";
  const formattedAmt =
    donation.currency === "NGN"
      ? `₦${donation.amount.toLocaleString()}`
      : `$${donation.amount.toLocaleString()}`;

  const payload = templateName
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: templateName,
          language: { code: templateLang },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: donation.donorName },
                { type: "text", text: formattedAmt },
                { type: "text", text: donation.projectTitle },
                { type: "text", text: donation.id },
              ],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: {
          preview_url: false,
          body: formatReceiptText(donation),
        },
      };

  try {
    const response = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errData = (await response.json().catch(() => ({}))) as {
        error?: { message?: string };
      };
      return {
        sent: false,
        error: errData.error?.message || `WhatsApp API error (${response.status})`,
      };
    }

    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Network error calling WhatsApp API.",
    };
  }
}
