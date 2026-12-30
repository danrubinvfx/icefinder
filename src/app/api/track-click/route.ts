import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { normalizeAffiliateCategory } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const raw = await req.text();
    const body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};

    const partner =
      typeof body.partner === "string" ? body.partner.trim().slice(0, 120) : "";
    if (!partner) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const category = normalizeAffiliateCategory(
      typeof body.category === "string" ? body.category : null,
    );
    const page =
      typeof body.page === "string" && body.page.trim()
        ? body.page.trim().slice(0, 256)
        : null;

    await prisma.affiliateClick.create({
      data: {
        partner,
        category,
        page,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.warn("[api/track-click] failed to log affiliate click:", err);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
