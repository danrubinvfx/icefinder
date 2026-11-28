import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();

  if (!id) {
    return new NextResponse(
      renderHtml("Missing alert ID", "We could not find an alert subscription to unsubscribe."),
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }

  try {
    const sub = await prisma.alertSubscription.findUnique({
      where: { id },
      select: { id: true, sessionTitle: true, facilityName: true, status: true },
    });

    if (!sub) {
      return new NextResponse(
        renderHtml("Alert not found", "This spot alert subscription may have already been removed."),
        { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } },
      );
    }

    if (sub.status !== "unsubscribed") {
      await prisma.alertSubscription.update({
        where: { id },
        data: { status: "unsubscribed" },
      });
    }

    return new NextResponse(
      renderHtml(
        "Unsubscribed from Spot Alert",
        `You will no longer receive spot drop alerts for <strong>${escapeHtml(sub.sessionTitle)}</strong> at <strong>${escapeHtml(sub.facilityName)}</strong>.`,
      ),
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  } catch (err) {
    console.error("[IceFinder] Unsubscribe error:", err);
    return new NextResponse(
      renderHtml("Something went wrong", "Please try again or contact support if the issue persists."),
      { status: 500, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderHtml(title: string, messageHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} | IceFinder</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #0f172a; margin: 0; padding: 32px 16px;">
  <div style="max-width: 480px; margin: 40px auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; text-align: center; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);">
    <h1 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 800; color: #0c2a43;">${escapeHtml(title)}</h1>
    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">${messageHtml}</p>
    <a href="https://www.icefinder.ca" style="display: inline-block; background-color: #0c2a43; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 24px; border-radius: 10px;">
      Back to IceFinder
    </a>
  </div>
</body>
</html>`;
}
