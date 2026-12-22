export const BRAND = {
  name: "Sora Sanctuary Nairobi",
  short: "Sora Sanctuary",
  tagline: "Holistic Spa · Hair Atelier · Botanical Wellness",
  address: "Limuru Road, Gigiri, Nairobi",
  area: "Runda · Gigiri, Nairobi",
  whatsapp: "+254 113 196 070",
  whatsappDigits: "254113196070",
  email: "bookings@sorasanctuary.co.ke",
  hours: "Daily · 08:00 – 20:00 EAT",
};

export type Category = "Body Rituals" | "Facials & Skin" | "Hair Atelier" | "Nails & Grooming" | "Packages";
export const CATEGORIES: Category[] = ["Body Rituals", "Facials & Skin", "Hair Atelier", "Nails & Grooming", "Packages"];

export interface Treatment {
  id: string;
  name: string;
  category: Category;
  durationMin: number;
  priceKsh: number;
  description: string;
  ritual?: RitualWorld;
  signature?: boolean;
}

export type RitualWorld =
  | "Deep Tissue & Basalt Stone"
  | "Botanical Facial & Glow"
  | "Hair Atelier & Scalp Ritual"
  | "Half-Day Sanctuary Escape";

export const RITUAL_WORLDS: { name: RitualWorld; treatmentId: string; mood: string; note: string }[] = [
  { name: "Deep Tissue & Basalt Stone", treatmentId: "basalt-stone", mood: "Warm amber · slow cadence", note: "Heated Kenyan basalt, cold-pressed marula and baobab oils release deep muscular tension." },
  { name: "Botanical Facial & Glow", treatmentId: "botanical-glow", mood: "Rose clay · soft light", note: "Indigenous botanicals, cool rose quartz and lymphatic sculpting for luminous skin." },
  { name: "Hair Atelier & Scalp Ritual", treatmentId: "scalp-ritual", mood: "Eucalyptus · brisk cadence", note: "Steam, rosemary scalp elixir and a restorative massage in our walnut atelier." },
  { name: "Half-Day Sanctuary Escape", treatmentId: "half-day-escape", mood: "Golden hour · floating stones", note: "Three unhurried hours: soak, body ritual, facial and the garden tea pavilion." },
];

export const TREATMENTS: Treatment[] = [
  { id: "basalt-stone", name: "Deep Tissue & Basalt Stone Ritual", category: "Body Rituals", durationMin: 90, priceKsh: 12500, description: "Heated basalt stones glide along the spine while firm, focused pressure releases chronic tension.", ritual: "Deep Tissue & Basalt Stone", signature: true },
  { id: "abhyanga", name: "Warm Marula Oil Abhyanga", category: "Body Rituals", durationMin: 60, priceKsh: 8500, description: "Rhythmic full-body strokes with warmed marula and sesame oil to calm the nervous system." },
  { id: "body-polish", name: "Coffee & Baobab Body Polish", category: "Body Rituals", durationMin: 45, priceKsh: 6800, description: "Kenyan AA coffee grounds and baobab butter exfoliate and deeply nourish the skin." },
  { id: "couples-journey", name: "Couples Basalt Journey", category: "Body Rituals", durationMin: 120, priceKsh: 22000, description: "Side-by-side stone ritual in our private couples suite, finished with herbal tea." },
  { id: "botanical-glow", name: "Botanical Glow Facial", category: "Facials & Skin", durationMin: 75, priceKsh: 9800, description: "Double cleanse, botanical enzyme peel, lymphatic massage and a nourishing mask.", ritual: "Botanical Facial & Glow", signature: true },
  { id: "gua-sha", name: "Rose Quartz Sculpting Facial", category: "Facials & Skin", durationMin: 60, priceKsh: 8200, description: "Cool rose quartz gua sha lifts and sculpts, easing puffiness and jaw tension." },
  { id: "hydrating-rose", name: "Hydrating Rose & Aloe Ritual", category: "Facials & Skin", durationMin: 45, priceKsh: 6500, description: "A gentle hydration ritual for dehydrated or post-flight skin." },
  { id: "scalp-ritual", name: "Signature Hair & Scalp Ritual", category: "Hair Atelier", durationMin: 75, priceKsh: 8500, description: "Scalp analysis, rosemary steam, elixir massage, wash and a tailored blow-dry.", ritual: "Hair Atelier & Scalp Ritual", signature: true },
  { id: "cut-finish", name: "Precision Cut & Finish", category: "Hair Atelier", durationMin: 60, priceKsh: 5500, description: "Consultation, couture cut and finish by our senior stylists." },
  { id: "colour-gloss", name: "Botanical Colour & Gloss", category: "Hair Atelier", durationMin: 120, priceKsh: 14500, description: "Low-ammonia botanical colour with a high-shine gloss treatment." },
  { id: "silk-press", name: "Silk Press & Scalp Steam", category: "Hair Atelier", durationMin: 90, priceKsh: 7000, description: "Hydrating steam, heat-protective silk press and a healthy, weightless finish." },
  { id: "manicure", name: "Sanctuary Botanical Manicure", category: "Nails & Grooming", durationMin: 45, priceKsh: 3500, description: "Warm oil soak, cuticle care, hand massage and a clean, natural finish." },
  { id: "pedicure", name: "Basalt Stone Pedicure", category: "Nails & Grooming", durationMin: 60, priceKsh: 4800, description: "Foot soak, warm stone massage and polish for tired feet." },
  { id: "brow-lash", name: "Brow Shape & Lash Define", category: "Nails & Grooming", durationMin: 45, priceKsh: 3200, description: "Precision brow mapping and a soft lash tint." },
  { id: "half-day-escape", name: "Half-Day Sanctuary Escape", category: "Packages", durationMin: 180, priceKsh: 24500, description: "Mineral soak, 90-minute basalt ritual, botanical facial and garden tea pavilion.", ritual: "Half-Day Sanctuary Escape", signature: true },
  { id: "bridal-prep", name: "Bridal Preparation Ritual", category: "Packages", durationMin: 150, priceKsh: 28000, description: "Glow facial, body polish, hair styling trial and manicure for the bride-to-be." },
  { id: "post-flight", name: "Post-Flight Recovery Ritual", category: "Packages", durationMin: 105, priceKsh: 14500, description: "Leg-focused drainage massage, hydrating facial and herbal tea for long-haul arrivals." },
];

export interface AddOn { id: string; name: string; priceKsh: number; durationMin: number; description: string }
export const ADD_ONS: AddOn[] = [
  { id: "steam", name: "Aromatherapy Steam", priceKsh: 2500, durationMin: 20, description: "Eucalyptus and lemongrass steam to open the senses." },
  { id: "scalp-elixir", name: "Scalp Elixir", priceKsh: 1800, durationMin: 15, description: "Rosemary and castor elixir massage." },
  { id: "tea-lounge", name: "Herbal Tea Lounge", priceKsh: 1200, durationMin: 30, description: "Unhurried tea service in the garden pavilion." },
];

export interface Therapist { id: string; name: string; role: string; focus: Category[] }
export const THERAPISTS: Therapist[] = [
  { id: "any", name: "First Available Senior Therapist", role: "Sanctuary team", focus: [] },
  { id: "amani", name: "Amani W.", role: "Senior Body Therapist · 11 yrs", focus: ["Body Rituals", "Packages"] },
  { id: "njeri", name: "Njeri K.", role: "Lead Skin Therapist · 9 yrs", focus: ["Facials & Skin", "Packages"] },
  { id: "wambui", name: "Wambui N.", role: "Holistic Ritualist · 8 yrs", focus: ["Body Rituals", "Facials & Skin", "Packages"] },
  { id: "faith", name: "Faith M.", role: "Creative Hair Director · 12 yrs", focus: ["Hair Atelier", "Nails & Grooming"] },
];

export const TIME_SLOTS = ["08:00", "09:30", "11:00", "12:30", "14:00", "15:30", "17:00", "18:30"];
export const PAYMENT_OPTIONS = ["M-Pesa 30% Deposit", "Pay at Sanctuary"] as const;
export type PaymentOption = (typeof PAYMENT_OPTIONS)[number];

export interface MembershipTier { id: string; name: string; monthlyKsh: number; includes: string[]; featured?: boolean }
export const MEMBERSHIP_TIERS: MembershipTier[] = [
  { id: "ritual-guest", name: "Ritual Guest", monthlyKsh: 9500, includes: ["One 60-minute ritual each month", "10% off additional treatments", "Garden tea lounge access"] },
  { id: "sanctuary-circle", name: "Sanctuary Circle", monthlyKsh: 18500, includes: ["Two rituals each month (up to 90 min)", "Complimentary Aromatherapy Steam", "Priority weekend booking", "15% off retail botanicals"], featured: true },
  { id: "atelier-patron", name: "Atelier Patron", monthlyKsh: 32000, includes: ["Four rituals or atelier services monthly", "Monthly hair & scalp ritual included", "Guest passes for two", "Private suite on request"] },
];

export const GIFT_VOUCHERS = [
  { name: "Gift Voucher — Ritual Escape", valueKsh: 15000 },
  { name: "Gift Voucher — Sanctuary Day", valueKsh: 25000 },
  { name: "Gift Voucher — Custom Amount", valueKsh: 0 },
];

export function formatKsh(n: number): string {
  return "KSh " + Math.round(n).toLocaleString("en-KE");
}

export function ritualForTreatment(id: string): RitualWorld | undefined {
  const t = TREATMENTS.find((x) => x.id === id);
  if (!t) return undefined;
  if (t.ritual) return t.ritual;
  if (t.category === "Facials & Skin") return "Botanical Facial & Glow";
  if (t.category === "Hair Atelier" || t.category === "Nails & Grooming") return "Hair Atelier & Scalp Ritual";
  if (t.category === "Packages") return "Half-Day Sanctuary Escape";
  return "Deep Tissue & Basalt Stone";
}
