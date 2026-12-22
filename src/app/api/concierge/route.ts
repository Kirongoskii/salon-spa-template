import { NextResponse } from "next/server";
import { ADD_ONS, MEMBERSHIP_TIERS, THERAPISTS, TREATMENTS, formatKsh } from "@/data/spa";

export interface ConciergePrefill {
  treatmentId?: string;
  addOns?: string[];
  therapist?: string;
}

export interface ConciergeAction {
  type: "prefill_booking" | "open_menu" | "open_memberships";
  label: string;
  prefill?: ConciergePrefill;
  category?: string;
}

interface ConciergeReply {
  reply: string;
  actions: ConciergeAction[];
  source: "gemini" | "structured";
}

function pick(q: string) {
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  if (has("bridal", "bride", "wedding", "ruracio")) return TREATMENTS.find((t) => t.id === "bridal-prep")!;
  if (has("flight", "jet lag", "jetlag", "travel", "airport", "jkia", "long-haul", "long haul")) return TREATMENTS.find((t) => t.id === "post-flight")!;
  if (has("couple", "anniversary", "partner", "two of us", "for two")) return TREATMENTS.find((t) => t.id === "couples-journey")!;
  if (has("half day", "half-day", "escape", "pamper day", "spa day", "retreat", "birthday")) return TREATMENTS.find((t) => t.id === "half-day-escape")!;
  if (has("scalp", "hair", "colour", "color", "cut", "braid", "blow dry", "blowdry", "silk press")) {
    if (has("colour", "color")) return TREATMENTS.find((t) => t.id === "colour-gloss")!;
    if (has("silk")) return TREATMENTS.find((t) => t.id === "silk-press")!;
    if (has("cut")) return TREATMENTS.find((t) => t.id === "cut-finish")!;
    return TREATMENTS.find((t) => t.id === "scalp-ritual")!;
  }
  if (has("facial", "skin", "glow", "acne", "dull", "puffy")) {
    if (has("sculpt", "puffy", "gua")) return TREATMENTS.find((t) => t.id === "gua-sha")!;
    return TREATMENTS.find((t) => t.id === "botanical-glow")!;
  }
  if (has("nail", "manicure", "pedicure", "feet")) return has("pedicure", "feet") ? TREATMENTS.find((t) => t.id === "pedicure")! : TREATMENTS.find((t) => t.id === "manicure")!;
  if (has("polish", "scrub", "exfoliat")) return TREATMENTS.find((t) => t.id === "body-polish")!;
  if (has("stress", "tension", "back", "shoulder", "deep tissue", "sore", "knot", "relax", "calm", "sleep", "burnout", "tired")) {
    if (has("gentle", "relax", "calm", "sleep") && !has("deep", "tension", "back", "knot")) return TREATMENTS.find((t) => t.id === "abhyanga")!;
    return TREATMENTS.find((t) => t.id === "basalt-stone")!;
  }
  return null;
}

function structuredReply(message: string): ConciergeReply {
  const q = message.toLowerCase();
  if (/member|gift|voucher|subscription/.test(q)) {
    const lines = MEMBERSHIP_TIERS.map((t) => `• ${t.name} — ${formatKsh(t.monthlyKsh)}/month`).join("\n");
    return {
      reply: `Our monthly sanctuary memberships:\n${lines}\n\nDigital gift vouchers start at ${formatKsh(15000)} and can be sent straight to your recipient.`,
      actions: [{ type: "open_memberships", label: "View memberships & gifts" }],
      source: "structured",
    };
  }
  if (/price|menu|list|how much|treatments|services/.test(q) && !pick(q)) {
    const lines = TREATMENTS.filter((t) => t.signature).map((t) => `• ${t.name} — ${t.durationMin} min · ${formatKsh(t.priceKsh)}`).join("\n");
    return { reply: `Our signature rituals:\n${lines}\n\nTell me how you want to feel and I'll suggest the right ritual.`, actions: [{ type: "open_menu", label: "Open treatment menu" }], source: "structured" };
  }
  const t = pick(q);
  if (!t) {
    return {
      reply:
        "Karibu to Sora Sanctuary. Tell me what you need — stress relief, glowing skin, bridal prep, post-flight recovery or hair care — and I'll recommend a ritual with exact pricing and reserve it for you.",
      actions: [{ type: "open_menu", label: "Browse the treatment menu" }],
      source: "structured",
    };
  }
  const addOns = ADD_ONS.filter((a) => (q.includes("steam") && a.id === "steam") || (q.includes("elixir") && a.id === "scalp-elixir") || (q.includes("tea") && a.id === "tea-lounge"));
  const total = t.priceKsh + addOns.reduce((s, a) => s + a.priceKsh, 0);
  const dur = t.durationMin + addOns.reduce((s, a) => s + a.durationMin, 0);
  const therapist = THERAPISTS.find((th) => th.focus.includes(t.category));
  return {
    reply: `I'd recommend the ${t.name} (${t.durationMin} min, ${formatKsh(t.priceKsh)}). ${t.description}${addOns.length ? `\n\nWith ${addOns.map((a) => a.name).join(" + ")} your total is ${formatKsh(total)} for ${dur} min.` : ""}${therapist ? `\n\n${therapist.name} (${therapist.role}) would be a lovely match.` : ""}\n\nShall I reserve it? I can pre-fill the booking desk for you.`,
    actions: [
      { type: "prefill_booking", label: `Reserve ${t.name}`, prefill: { treatmentId: t.id, addOns: addOns.map((a) => a.id), therapist: therapist?.id } },
      { type: "open_menu", label: "See other treatments", category: t.category },
    ],
    source: "structured",
  };
}

async function geminiReply(message: string, history: { role: string; content: string }[]): Promise<ConciergeReply | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const catalogue = TREATMENTS.map((t) => `${t.id}: ${t.name} [${t.category}] ${t.durationMin}min ${formatKsh(t.priceKsh)}`).join("\n");
  const addOns = ADD_ONS.map((a) => `${a.id}: ${a.name} ${formatKsh(a.priceKsh)}`).join("\n");
  const prompt = `You are the warm, refined AI Wellness Concierge for Sora Sanctuary Nairobi, a holistic spa and hair atelier on Limuru Road, Gigiri. Recommend rituals by mood or goal, quote exact KSh prices. Reply ONLY with JSON: {"reply": string, "treatmentId": string|null, "addOns": string[], "category": string|null}. Keep reply under 90 words.\nTreatments:\n${catalogue}\nAdd-ons:\n${addOns}\nConversation:\n${history.slice(-6).map((h) => h.role + ": " + h.content).join("\n")}\nGuest: ${message}`;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.5, responseMimeType: "application/json" } }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const parsed = JSON.parse(text);
    if (!parsed.reply) return null;
    const actions: ConciergeAction[] = [];
    const t = TREATMENTS.find((x) => x.id === parsed.treatmentId);
    if (t) actions.push({ type: "prefill_booking", label: `Reserve ${t.name}`, prefill: { treatmentId: t.id, addOns: Array.isArray(parsed.addOns) ? parsed.addOns.filter((a: string) => ADD_ONS.some((x) => x.id === a)) : [] } });
    actions.push({ type: "open_menu", label: "Open treatment menu", category: parsed.category ?? t?.category });
    return { reply: String(parsed.reply), actions, source: "gemini" };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = String(body.message ?? "").trim().slice(0, 1000);
    const history = Array.isArray(body.history) ? body.history : [];
    if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });
    const ai = await geminiReply(message, history);
    return NextResponse.json(ai ?? structuredReply(message));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Concierge unavailable" }, { status: 500 });
  }
}
