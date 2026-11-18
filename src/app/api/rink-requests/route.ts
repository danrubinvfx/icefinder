import { NextResponse } from "next/server";
import { Resend } from "resend";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED_SESSION_TYPES = new Set([
  "Public Skate",
  "Drop-in Hockey",
  "Stick & Puck",
  "Figure Skating",
]);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawRinkName = typeof body.rinkName === "string" ? body.rinkName.trim() : "";
    const rawCity = typeof body.city === "string" ? body.city.trim() : "";
    const rawWebsiteUrl = typeof body.websiteUrl === "string" ? body.websiteUrl.trim() : "";
    const rawEmail = typeof body.requesterEmail === "string" ? body.requesterEmail.trim() : "";
    const rawTypes = Array.isArray(body.sessionTypes) ? body.sessionTypes : [];

    if (!rawRinkName || !rawCity) {
      return NextResponse.json(
        { error: "Rink / Arena Name and City / Municipality are required." },
        { status: 400 },
      );
    }

    const sessionTypes = rawTypes
      .filter((t: unknown): t is string => typeof t === "string" && ALLOWED_SESSION_TYPES.has(t));

    const record = await prisma.rinkRequest.create({
      data: {
        rinkName: rawRinkName,
        city: rawCity,
        websiteUrl: rawWebsiteUrl || null,
        sessionTypes,
        requesterEmail: rawEmail || null,
      },
    });

    // Non-blocking Resend notification email
    try {
      const resendApiKey = process.env.RESEND_API_KEY;
      if (resendApiKey) {
        const resend = new Resend(resendApiKey);
        const fromAddress =
          process.env.RESEND_FROM_EMAIL || "IceFinder System <onboarding@resend.dev>";

        await resend.emails.send({
          from: fromAddress,
          to: "danielrubin76@gmail.com",
          subject: `🏟️ New Rink Request: [${rawCity}] ${rawRinkName}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
              <h2 style="color: #0f172a; margin-top: 0;">🏟️ New Rink Request</h2>
              <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; width: 150px; color: #64748b;">Rink / Arena:</td>
                  <td style="padding: 8px 0;"><strong>${escapeHtml(rawRinkName)}</strong></td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #64748b;">City / Municipality:</td>
                  <td style="padding: 8px 0;">${escapeHtml(rawCity)}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Schedule URL:</td>
                  <td style="padding: 8px 0;">${rawWebsiteUrl ? escapeHtml(rawWebsiteUrl) : "Not provided"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Disciplines Wanted:</td>
                  <td style="padding: 8px 0;">${sessionTypes.length > 0 ? escapeHtml(sessionTypes.join(", ")) : "None selected"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Notify Email:</td>
                  <td style="padding: 8px 0;">${rawEmail ? escapeHtml(rawEmail) : "Not provided"}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold; color: #64748b;">Submitted At:</td>
                  <td style="padding: 8px 0; font-size: 13px; color: #64748b;">${record.createdAt.toISOString()}</td>
                </tr>
              </table>
              <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
                Request ID: ${record.id} · IceFinder Rink Intake
              </div>
            </div>
          `,
        });
      } else {
        console.warn("[IceFinder] RESEND_API_KEY is not set. Rink request email skipped.");
      }
    } catch (emailErr) {
      console.error("[IceFinder] Resend rink request notification failed (non-blocking):", emailErr);
    }

    return NextResponse.json({
      success: true,
      id: record.id,
      message: "Thanks! We've received your rink request.",
    });
  } catch (err) {
    console.error("[IceFinder] Rink request error:", err);
    return NextResponse.json(
      { error: "Failed to submit rink request. Please try again." },
      { status: 500 },
    );
  }
}
