import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { notifyN8nWebhook } from "@/lib/n8n";
import { ADD_ONS, PAYMENT_OPTIONS, THERAPISTS, TIME_SLOTS, TREATMENTS, formatKsh } from "@/data/spa";

function generateCode(): string {
  return `SSR-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const supabase = getSupabaseServerClient();
    let query = supabase.from("spa_appointments").select("*").order("created_at", { ascending: false }).limit(300);
    if (status && status !== "All") query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ appointments: data ?? [] });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load appointments" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const clientName = String(body.client_name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const email = body.email ? String(body.email).trim() : null;
    const treatment = TREATMENTS.find((t) => t.id === body.treatment_id) ?? TREATMENTS.find((t) => t.name === body.treatment_name);
    const addOnIds: string[] = Array.isArray(body.add_ons) ? body.add_ons.map(String) : [];
    const addOns = ADD_ONS.filter((a) => addOnIds.includes(a.id) || addOnIds.includes(a.name));
    const therapist = THERAPISTS.find((t) => t.id === body.therapist || t.name === body.therapist) ?? THERAPISTS[0];
    const date = String(body.appointment_date ?? "").trim();
    const slot = String(body.time_slot ?? "").trim();
    const payment = (PAYMENT_OPTIONS as readonly string[]).includes(String(body.payment_option)) ? String(body.payment_option) : "Pay at Sanctuary";
    const notes = body.notes ? String(body.notes).trim().slice(0, 800) : null;

    if (!clientName || !phone || !date || !slot) {
      return NextResponse.json({ error: "Please provide your name, phone number, date and time." }, { status: 400 });
    }
    if (!treatment) return NextResponse.json({ error: "Please choose a treatment." }, { status: 400 });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "Invalid date." }, { status: 400 });
    if (!TIME_SLOTS.includes(slot)) return NextResponse.json({ error: "Invalid time slot." }, { status: 400 });
    if (phone.replace(/\D/g, "").length < 9) return NextResponse.json({ error: "Please enter a valid phone number." }, { status: 400 });

    const total = treatment.priceKsh + addOns.reduce((s, a) => s + a.priceKsh, 0);
    const duration = treatment.durationMin + addOns.reduce((s, a) => s + a.durationMin, 0);
    const supabase = getSupabaseServerClient();

    let data = null;
    let lastError = "";
    for (let attempt = 0; attempt < 4 && !data; attempt++) {
      const res = await supabase
        .from("spa_appointments")
        .insert({
          ref_code: generateCode(),
          client_name: clientName,
          phone,
          email,
          category: treatment.category,
          treatment_name: treatment.name,
          add_ons: addOns.length ? addOns.map((a) => a.name).join(", ") : null,
          therapist: therapist.name,
          appointment_date: date,
          time_slot: slot,
          duration_min: duration,
          total_ksh: total,
          payment_option: payment,
          notes,
          status: "Pending",
        })
        .select()
        .single();
      if (res.error) lastError = res.error.message;
      else data = res.data;
    }
    if (!data) return NextResponse.json({ error: lastError || "Could not save booking" }, { status: 500 });

    const code = data.ref_code as string;
    const deposit = payment.startsWith("M-Pesa") ? ` M-Pesa deposit (30%): ${formatKsh(total * 0.3)}.` : "";
    const whatsappText = `Hello Sora Sanctuary! I'd like to confirm booking ${code}: ${clientName} · ${treatment.name}${addOns.length ? " + " + addOns.map((a) => a.name).join(", ") : ""} · ${date} at ${slot} with ${therapist.name}. Total ${formatKsh(total)} (${payment}).${deposit}`;

    void notifyN8nWebhook({
      event: "appointment.created",
      brand: "Sora Sanctuary Nairobi",
      code,
      summary: `${code} | ${clientName} | ${treatment.name} | ${date} ${slot} | ${therapist.name} | ${formatKsh(total)}`,
      whatsappText,
      data: data as Record<string, unknown>,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        appointment: data,
        whatsappText,
        whatsappUrl: `https://wa.me/254113196070?text=${encodeURIComponent(whatsappText)}`,
        depositKsh: payment.startsWith("M-Pesa") ? Math.round(total * 0.3) : 0,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create appointment" }, { status: 500 });
  }
}
