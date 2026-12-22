import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { notifyN8nWebhook } from "@/lib/n8n";
import { GIFT_VOUCHERS, MEMBERSHIP_TIERS, formatKsh } from "@/data/spa";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.from("spa_memberships").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ memberships: data ?? [] });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load memberships" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const clientName = String(body.client_name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const email = body.email ? String(body.email).trim() : null;
    const isGift = Boolean(body.is_gift);
    const tierName = String(body.tier_name ?? "").trim();
    if (!clientName || !phone || !tierName) {
      return NextResponse.json({ error: "Please provide your name, phone number and a membership or voucher." }, { status: 400 });
    }
    const tier = MEMBERSHIP_TIERS.find((t) => t.name === tierName);
    const voucher = GIFT_VOUCHERS.find((v) => v.name === tierName);
    if (!tier && !voucher) return NextResponse.json({ error: "Unknown membership tier or voucher." }, { status: 400 });
    let amount = tier ? tier.monthlyKsh : voucher!.valueKsh;
    if (voucher && voucher.valueKsh === 0) {
      amount = Math.max(0, Math.min(500000, Math.round(Number(body.amount_ksh) || 0)));
      if (amount < 1000) return NextResponse.json({ error: "Custom vouchers start at KSh 1,000." }, { status: 400 });
    }
    const supabase = getSupabaseServerClient();
    let data = null;
    let lastError = "";
    for (let attempt = 0; attempt < 4 && !data; attempt++) {
      const res = await supabase
        .from("spa_memberships")
        .insert({
          ref_code: `SSM-${Math.floor(1000 + Math.random() * 9000)}`,
          client_name: clientName,
          phone,
          email,
          tier_name: tierName,
          monthly_ksh: amount,
          is_gift: isGift || Boolean(voucher),
          recipient_name: body.recipient_name ? String(body.recipient_name).trim() : null,
          message: body.message ? String(body.message).trim().slice(0, 800) : null,
          status: "New",
        })
        .select()
        .single();
      if (res.error) lastError = res.error.message;
      else data = res.data;
    }
    if (!data) return NextResponse.json({ error: lastError || "Could not save request" }, { status: 500 });

    const code = data.ref_code as string;
    const whatsappText = `Hello Sora Sanctuary! Following up on ${data.is_gift ? "gift voucher" : "membership"} request ${code}: ${clientName} · ${tierName} (${formatKsh(amount)}${data.is_gift ? "" : "/month"}).`;
    void notifyN8nWebhook({
      event: "membership.created",
      brand: "Sora Sanctuary Nairobi",
      code,
      summary: `${code} | ${clientName} | ${tierName} | ${formatKsh(amount)}`,
      whatsappText,
      data: data as Record<string, unknown>,
      timestamp: new Date().toISOString(),
    });
    return NextResponse.json(
      { membership: data, whatsappText, whatsappUrl: `https://wa.me/254113196070?text=${encodeURIComponent(whatsappText)}` },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create membership request" }, { status: 500 });
  }
}
