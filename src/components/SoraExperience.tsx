"use client";
import { MobileStickyCta } from "./MobileStickyCta";

import React, { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Menu, X, MessageCircle } from "lucide-react";
import {
  ADD_ONS, BRAND, CATEGORIES, GIFT_VOUCHERS, MEMBERSHIP_TIERS, PAYMENT_OPTIONS, RITUAL_WORLDS, THERAPISTS, TIME_SLOTS, TREATMENTS,
  formatKsh, ritualForTreatment, type Category, type PaymentOption, type RitualWorld,
} from "@/data/spa";
import type { ConciergeAction } from "@/app/api/concierge/route";
import EditorialReveal from "@/components/EditorialReveal";
import AiConcierge from "@/components/AiConcierge";

const RITUAL_PHOTOS: Record<RitualWorld, { src: string; alt: string }> = {
  "Deep Tissue & Basalt Stone": { src: "/images/treat-stone.webp", alt: "A guest relaxing during a hot stone massage" },
  "Botanical Facial & Glow": { src: "/images/treat-facial.webp", alt: "A guest enjoying a facial treatment" },
  "Hair Atelier & Scalp Ritual": { src: "/images/treat-hair.webp", alt: "A client having her hair styled in the salon" },
  "Half-Day Sanctuary Escape": { src: "/images/treat-escape.webp", alt: "A guest in a robe after a spa treatment" },
};

interface BookingForm {
  treatmentId: string;
  addOns: string[];
  therapist: string;
  date: string;
  slot: string;
  payment: PaymentOption;
  name: string;
  phone: string;
  email: string;
  notes: string;
}

interface Confirmation {
  ref_code: string;
  treatment_name: string;
  appointment_date: string;
  time_slot: string;
  therapist: string | null;
  total_ksh: number;
  duration_min: number;
  payment_option: string;
  whatsappUrl: string;
  depositKsh: number;
}

const NAV = [
  { href: "#rituals", label: "Treatments" },
  { href: "#menu", label: "Prices" },
  { href: "#memberships", label: "Memberships" },
  { href: "#visit", label: "Visit us" },
];

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function SoraExperience() {
  const [activeRitualIdx, setActiveRitualIdx] = useState<number>(0);
  const [scrolled, setScrolled] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [category, setCategory] = useState<Category | "All">("All");
  const [ritual, setRitual] = useState<RitualWorld>("Deep Tissue & Basalt Stone");

  const [form, setForm] = useState<BookingForm>({
    treatmentId: "basalt-stone", addOns: [], therapist: "any", date: "", slot: "11:00", payment: "M-Pesa 30% Deposit", name: "", phone: "", email: "", notes: "",
  });
  const [quick, setQuick] = useState({ treatmentId: "basalt-stone", therapist: "any", date: "" });
  const [bookStep, setBookStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const [memberForm, setMemberForm] = useState({ tier: MEMBERSHIP_TIERS[1].name, name: "", phone: "", email: "", isGift: false, recipient: "", message: "", amount: "" });
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [memberDone, setMemberDone] = useState<{ ref_code: string; tier_name: string; whatsappUrl: string } | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const treatment = useMemo(() => TREATMENTS.find((t) => t.id === form.treatmentId) ?? TREATMENTS[0], [form.treatmentId]);
  const selectedAddOns = useMemo(() => ADD_ONS.filter((a) => form.addOns.includes(a.id)), [form.addOns]);
  const total = treatment.priceKsh + selectedAddOns.reduce((s, a) => s + a.priceKsh, 0);
  const duration = treatment.durationMin + selectedAddOns.reduce((s, a) => s + a.durationMin, 0);
  const therapistName = THERAPISTS.find((t) => t.id === form.therapist)?.name ?? THERAPISTS[0].name;

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const chooseTreatment = useCallback((id: string, goToBook = true) => {
    setForm((f) => ({ ...f, treatmentId: id }));
    const r = ritualForTreatment(id);
    if (r) setRitual(r);
    setConfirmation(null);
    if (goToBook) setTimeout(() => scrollTo("book"), 60);
  }, []);

  const selectRitualWorld = (name: RitualWorld) => {
    setRitual(name);
    const world = RITUAL_WORLDS.find((w) => w.name === name);
    if (world) setForm((f) => ({ ...f, treatmentId: world.treatmentId }));
    setConfirmation(null);
  };

  const applyQuick = () => {
    setForm((f) => ({ ...f, treatmentId: quick.treatmentId, therapist: quick.therapist, date: quick.date || f.date }));
    const r = ritualForTreatment(quick.treatmentId);
    if (r) setRitual(r);
    setConfirmation(null);
    scrollTo("book");
  };

  const onConciergeAction = (a: ConciergeAction) => {
    setConciergeOpen(false);
    if (a.type === "prefill_booking" && a.prefill) {
      const p = a.prefill;
      setForm((f) => ({ ...f, treatmentId: p.treatmentId ?? f.treatmentId, addOns: p.addOns ?? f.addOns, therapist: p.therapist ?? f.therapist }));
      if (p.treatmentId) { const r = ritualForTreatment(p.treatmentId); if (r) setRitual(r); }
      setConfirmation(null);
      setTimeout(() => scrollTo("book"), 350);
    } else if (a.type === "open_menu") {
      if (a.category && (CATEGORIES as string[]).includes(a.category)) setCategory(a.category as Category);
      setTimeout(() => scrollTo("menu"), 350);
    } else if (a.type === "open_memberships") {
      setTimeout(() => scrollTo("memberships"), 350);
    }
  };

  const bookStep1Ref = useRef<HTMLDivElement>(null);

  const validateBookStep1 = (): boolean => {
    const container = bookStep1Ref.current;
    if (!container) return true;
    const controls = Array.from(
      container.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")
    );
    for (const el of controls) {
      if (!el.checkValidity()) {
        el.reportValidity();
        el.focus();
        return false;
      }
    }
    return true;
  };

  const advanceBookStep = () => {
    if (validateBookStep1()) setBookStep(2);
  };

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookStep === 1) {
      advanceBookStep();
      return;
    }
    if (!validateBookStep1()) {
      setBookStep(1);
      setTimeout(() => validateBookStep1(), 0);
      return;
    }
    setError(null);
    if (!form.name.trim() || !form.phone.trim() || !form.date) {
      setError("Please add your name, phone number and preferred date.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: form.name, phone: form.phone, email: form.email || null, treatment_id: form.treatmentId, add_ons: form.addOns,
          therapist: form.therapist, appointment_date: form.date, time_slot: form.slot, payment_option: form.payment, notes: form.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not book your appointment.");
      setConfirmation({ ...data.appointment, whatsappUrl: data.whatsappUrl, depositKsh: data.depositKsh });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not book your appointment.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    setMemberBusy(true);
    try {
      const isVoucher = GIFT_VOUCHERS.some((v) => v.name === memberForm.tier);
      const res = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: memberForm.name, phone: memberForm.phone, email: memberForm.email || null, tier_name: memberForm.tier,
          is_gift: memberForm.isGift || isVoucher, recipient_name: memberForm.recipient || null, message: memberForm.message || null,
          amount_ksh: memberForm.amount ? Number(memberForm.amount) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send your request.");
      setMemberDone({ ...data.membership, whatsappUrl: data.whatsappUrl });
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : "Could not send your request.");
    } finally {
      setMemberBusy(false);
    }
  };

  const startMembership = (tier: string, gift = false) => {
    setMemberForm((m) => ({ ...m, tier, isGift: gift }));
    setMemberDone(null);
    scrollTo("membership-enquiry");
  };

  const filtered = category === "All" ? TREATMENTS : TREATMENTS.filter((t) => t.category === category);
  const minDate = tomorrow();
  const world = RITUAL_WORLDS.find((w) => w.name === ritual)!;

  const fieldCls = "w-full appearance-none border-0 border-b border-[#3A2430]/25 bg-transparent px-0 py-2.5 text-[14px] text-[#3A2430] placeholder:text-[#3A2430]/35 focus:border-[#A4505F] focus:outline-none";
  const labelCls = "block font-mono text-[13px] text-[#3A2430]/55 font-medium";

  return (
    <div className="relative bg-[#FAF1EE]">
      {/* ───────── Header ───────── */}
      <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-500 ${scrolled || mobileNav ? "border-[#3A2430]/10 bg-[#FAF1EE]" : "border-transparent bg-[#FAF1EE]"}`}>
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:h-[72px] md:px-10">
          <a href="#top" className="flex items-baseline gap-2 text-[#3A2430]">
            <span className="font-serif text-[26px] leading-none tracking-tight md:text-[28px]">Sora</span>
            <span className="hidden text-[13px] text-[#3A2430]/65 sm:inline">Sanctuary</span>
          </a>
          <nav className="hidden items-center gap-8 lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="group relative text-[14px] text-[#3A2430]/75 transition hover:text-[#3A2430]">
                {n.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-[#A4505F] transition-transform duration-500 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 md:gap-3">
            <a href="#book" className="hidden rounded-full bg-[#A4505F] px-5 py-2.5 text-[14px] font-medium text-[#FFF8F5] transition hover:bg-[#B5626F] sm:inline-block">Book now</a>
            <button onClick={() => setMobileNav((v) => !v)} aria-label="Menu" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#3A2430]/20 text-[#3A2430] lg:hidden">
              {mobileNav ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {mobileNav && (
          <div className="border-t border-[#3A2430]/10 bg-[#FAF1EE] px-5 py-4 lg:hidden">
            <div className="flex flex-col divide-y divide-[#3A2430]/10">
              {[...NAV, { href: "#book", label: "Book an appointment" }].map((n) => (
                <a key={n.href} href={n.href} onClick={() => setMobileNav(false)} className="flex items-center justify-between py-3 font-serif text-2xl text-[#3A2430]">
                  {n.label}
                </a>
              ))}
              <button onClick={() => { setMobileNav(false); setConciergeOpen(true); }} className="py-3 text-left font-serif text-2xl text-[#3A2430]">Ask a question</button>
            </div>
          </div>
        )}
      </header>

      <section id="top" className="relative bg-[#221118] pt-24 pb-16 text-[#FAF1EE] md:pt-32 md:pb-24">
        <div className="mx-auto max-w-[1280px] px-5 md:px-10">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="text-center lg:col-span-7 lg:text-left">
              <p className="text-[13.5px] font-medium text-[#E8A9B0]">
                Limuru Road, Gigiri · Nairobi
              </p>
              <h1 className="animate-fade-up mt-4 font-serif text-[clamp(46px,6.8vw,86px)] leading-[0.94] tracking-[-0.03em] text-[#FAF1EE]">
                A quiet Gigiri spa for unhurried care.
              </h1>
              <p className="animate-fade-up-1 mx-auto mt-6 max-w-md text-[16.5px] leading-relaxed text-[#FAF1EE]/75 lg:mx-0">
                Basalt stone massage, botanical facials and scalp-first hair care in calm, private rooms.
              </p>
              <div className="animate-fade-up-2 mt-9">
                <a
                  href="#book"
                  className="group inline-flex items-center gap-3 rounded-full bg-[#FAF1EE] px-9 py-4 text-[15px] font-semibold text-[#221118] transition hover:bg-[#E8A9B0]"
                >
                  Book a treatment <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </a>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative mx-auto aspect-[4/5] max-w-[440px] overflow-hidden rounded-t-[220px] bg-[#3A2430] shadow-[0_32px_72px_-20px_rgba(0,0,0,0.7)]">
                <Image
                  src="/images/hero-sanctuary.webp"
                  alt="Limewash arches and a dark stone soaking basin inside Sora Sanctuary in Gigiri"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 460px"
                  className="object-cover object-[62%_50%]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Philosophy / Rituals index ───────── */}
      <section id="rituals" className="relative bg-[#FAF1EE] py-20 md:py-28">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <EditorialReveal className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="max-w-xs text-[14px] leading-relaxed text-[#3A2430]/70">
                Sora means sky in Japanese. Our sanctuary is built around slowness: warm stone underfoot, limewash that breathes, and therapists who never watch the clock.
              </p>
            </div>
            <h2 className="font-serif text-[36px] leading-[1.08] tracking-[-0.015em] md:col-span-8 md:text-[52px]">
              Our signature treatments.
            </h2>
          </EditorialReveal>

          <div className="mt-14 grid gap-px border border-[#3A2430]/15 bg-[#3A2430]/15 md:grid-cols-12">
            <EditorialReveal className="relative min-h-[320px] bg-[#FAF1EE] md:col-span-5 md:min-h-[560px]">
              <Image src="/images/ritual-massage.webp" alt="Amber botanical oils, basalt stones and linen on travertine" fill sizes="(max-width: 768px) 100vw, 42vw" className="object-cover" />
            </EditorialReveal>
            <div className="bg-[#FAF1EE] md:col-span-7">
              {RITUAL_WORLDS.map((w, i) => {
                const t = TREATMENTS.find((x) => x.id === w.treatmentId)!;
                return (
                  <EditorialReveal key={w.name} delay={i * 80}>
                    <button onClick={() => { selectRitualWorld(w.name); scrollTo("sanctuary"); }} className="group grid w-full grid-cols-[1fr_auto] items-start gap-5 border-b border-[#3A2430]/15 px-5 py-6 text-left transition-colors duration-500 hover:bg-[#F1E1DC] md:px-8 md:py-8">
                      <span>
                        <span className="block font-serif text-[24px] leading-[1.15] transition-transform duration-500 group-hover:translate-x-1 md:text-[30px]">{w.name}</span>
                        <span className="mt-2 block max-w-lg text-[13px] leading-relaxed text-[#3A2430]/65">{w.note}</span>
                      </span>
                      <span className="flex flex-col items-end gap-2">
                        <span className="font-mono text-[11px] text-[#3A2430]/70">{t.durationMin} min</span>
                        <span className="font-mono text-[11px]">{formatKsh(t.priceKsh)}</span>
                        <ArrowUpRight className="mt-2 h-4 w-4 text-[#A4505F] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </button>
                  </EditorialReveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Treatment Menu ───────── */}
      
      {/* TYPOGRAPHY-LED RITUAL SELECTOR */}
      <section className="border-y border-[#FAF1EE]/10 bg-[#221118] py-20 text-[#FAF1EE] md:py-28">
        <div className="mx-auto max-w-[1280px] px-5 md:px-10">
          <p className="mb-6 font-mono text-[13px] text-[#E8A9B0]">What does your body need today?</p>
          {(() => {
            const rituals = [
              {
                word: "MASSAGE",
                cat: "Body & Massage",
                desc: "Heated Rift Valley basalt stones and slow deep-tissue work in sound-softened private suites.",
                meta: "60 – 90 min · From KSh 6,500",
              },
              {
                word: "FACIALS",
                cat: "Skin & Facials",
                desc: "Botanical enzymatic resurfacing, lymphatic sculpting, and barrier-repair hydration tailored to Nairobi’s altitude.",
                meta: "60 – 75 min · From KSh 7,500",
              },
              {
                word: "HAIR",
                cat: "Hair & Scalp",
                desc: "Japanese-inspired scalp steam rituals, silk presses, and precision cuts that prioritise long-term hair health.",
                meta: "45 – 120 min · From KSh 4,500",
              },
            ];
            const cur = rituals[activeRitualIdx] ?? rituals[0];
            return (
              <div className="grid items-end gap-10 lg:grid-cols-12">
                <div className="flex flex-col items-start gap-1 lg:col-span-7" role="tablist" aria-label="Spa rituals">
                  {rituals.map((r, idx) => {
                    const isSel = idx === activeRitualIdx;
                    return (
                      <button
                        key={r.word}
                        type="button"
                        role="tab"
                        aria-selected={isSel}
                        onClick={() => setActiveRitualIdx(idx)}
                        className={
                          "cursor-pointer text-left font-serif text-[clamp(3.2rem,8vw,6.8rem)] leading-[0.92] tracking-[-0.03em] transition-colors " +
                          (isSel ? "text-[#E8A9B0]" : "text-[#FAF1EE]/20 hover:text-[#FAF1EE]/60")
                        }
                      >
                        {r.word}
                      </button>
                    );
                  })}
                </div>
                <div className="border-t border-[#FAF1EE]/15 pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0">
                  <p className="text-[19px] leading-relaxed text-[#FAF1EE]/88">{cur.desc}</p>
                  <p className="mt-4 font-mono text-[13px] text-[#E8A9B0]">{cur.meta}</p>
                  <a
                    href="#menu"
                    onClick={() => { document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" }); }}
                    className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-[#FAF1EE] px-8 py-3.5 text-[14px] font-semibold text-[#221118] transition hover:bg-[#E8A9B0]"
                  >
                    See {cur.word.toLowerCase()} menu <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      <section id="menu" className="candle-glow relative bg-[#3A2430] py-20 text-[#FAF1EE] md:py-28">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <EditorialReveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-serif text-[36px] leading-[1.08] md:text-[52px]">Treatments and prices</h2>
            </div>
            <p className="max-w-sm text-[14px] leading-relaxed text-[#FAF1EE]/65">Prices are in Kenyan Shillings. Every treatment includes herbal tea in the garden pavilion and use of the warm soaking basin.</p>
          </EditorialReveal>

          <div className="scrollbar-none mt-10 flex gap-2 overflow-x-auto border-b border-[#FAF1EE]/15 pb-4">
            {(["All", ...CATEGORIES] as (Category | "All")[]).map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`shrink-0 border px-4 py-2 font-mono text-[13px] transition font-medium ${category === c ? "border-[#A4505F] bg-[#A4505F] text-[#FFF8F5]" : "border-[#FAF1EE]/20 text-[#FAF1EE]/75 hover:border-[#FAF1EE]/60"}`}>
                {c}
              </button>
            ))}
          </div>

          <div className="mt-2 grid md:grid-cols-2 md:gap-x-14">
            {filtered.map((t, i) => (
              <EditorialReveal key={t.id} delay={(i % 2) * 60} className="group border-b border-[#FAF1EE]/12 py-5 md:py-6">
                <div className="flex items-baseline gap-3">
                  <h3 className="font-serif text-[24px] leading-tight md:text-[28px]">
                    {t.name}
                    {t.signature && <span className="ml-2 align-middle font-mono text-[13px] text-[#E8A9B0] font-medium">Signature</span>}
                  </h3>
                  <span className="mx-1 hidden flex-1 border-b border-dotted border-[#FAF1EE]/30 sm:block" />
                  <span className="ml-auto shrink-0 font-mono text-[13px] tabular-nums sm:ml-0">{formatKsh(t.priceKsh)}</span>
                </div>
                <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-[#FAF1EE]/60">{t.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-mono text-[13px] text-[#FAF1EE]/50 font-medium">{t.category} · {t.durationMin} min</span>
                  <button onClick={() => chooseTreatment(t.id)} className="flex items-center gap-1.5 font-mono text-[13px] text-[#E8A9B0] transition hover:text-[#F4D3D3] font-medium">
                    Book <ArrowRight className="h-3 w-3 transition group-hover:translate-x-1" />
                  </button>
                </div>
              </EditorialReveal>
            ))}
          </div>

          <EditorialReveal className="mt-14 grid gap-px border border-[#FAF1EE]/15 bg-[#FAF1EE]/15 md:grid-cols-4">
            <div className="bg-[#3A2430] p-6">
              <p className="font-serif text-[24px] leading-tight">Add to any treatment</p>
            </div>
            {ADD_ONS.map((a) => (
              <div key={a.id} className="bg-[#3A2430] p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-serif text-[22px]">{a.name}</p>
                  <p className="font-mono text-[12px]">+{formatKsh(a.priceKsh)}</p>
                </div>
                <p className="mt-2 text-[13px] text-[#FAF1EE]/60">{a.description}</p>
                <p className="mt-3 font-mono text-[13px] text-[#FAF1EE]/45 font-medium">+{a.durationMin} min</p>
              </div>
            ))}
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── Hair Atelier spread ───────── */}
      <section className="relative bg-[#FAF1EE]">
        <div className="mx-auto grid max-w-[1440px] md:grid-cols-12">
          <EditorialReveal className="flex flex-col justify-center px-5 py-16 md:col-span-5 md:px-10 md:py-24">
            <h2 className="font-serif text-[36px] leading-[1.08] md:text-[52px]">Hair care that starts at the scalp.</h2>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[#3A2430]/70">
              Walnut-framed mirrors, aged brass and warm plaster light. Our creative director Faith M. pairs couture cutting with rosemary scalp steam and restorative massage — healthy hair begins at the root.
            </p>
            <div className="mt-8 grid grid-cols-3 divide-x divide-[#3A2430]/15 border-y border-[#3A2430]/15">
              {[["12", "years directing"], ["4", "senior stylists"], ["75", "min scalp treatment"]].map(([n, l]) => (
                <div key={l} className="px-3 py-4 first:pl-0">
                  <p className="font-serif text-[38px] leading-none">{n}</p>
                  <p className="mt-1 font-mono text-[13px] text-[#3A2430]/55 font-medium">{l}</p>
                </div>
              ))}
            </div>
            <button onClick={() => { setCategory("Hair Atelier"); scrollTo("menu"); }} className="mt-8 inline-flex w-fit items-center gap-3 border-b border-[#3A2430] pb-1 font-mono text-[13px] font-medium ">
              See hair treatments <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </EditorialReveal>
          <EditorialReveal delay={120} className="relative min-h-[360px] md:col-span-7 md:min-h-[680px]">
            <Image src="/images/hair-atelier.webp" alt="Walnut mirrors and brass basins in the Sora hair atelier" fill sizes="(max-width: 768px) 100vw, 58vw" className="object-cover" />
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── 3D Sanctuary + Booking ───────── */}
      <section id="sanctuary" className="candle-glow relative overflow-hidden bg-[#3A2430] text-[#FAF1EE]">
        <div className="mx-auto max-w-[1440px] px-5 pb-20 pt-20 md:px-10 md:pb-28 md:pt-28">
          <EditorialReveal className="grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <h2 className="font-serif text-[36px] leading-[1.08] md:text-[52px]">Book your appointment.</h2>
            </div>
            <p className="text-[14px] leading-relaxed text-[#FAF1EE]/65 md:col-span-4">
              Pick a treatment, choose your therapist and a time that suits you.
            </p>
          </EditorialReveal>

          <div className="mt-12 grid gap-px border border-[#FAF1EE]/15 bg-[#FAF1EE]/15 lg:grid-cols-12">
            <div className="relative flex flex-col bg-[#321E29] lg:col-span-7">
              <div className="relative min-h-[300px] flex-1 overflow-hidden sm:min-h-[400px] lg:min-h-[560px]">
                {RITUAL_WORLDS.map((w) => (
                  <Image
                    key={w.name}
                    src={RITUAL_PHOTOS[w.name].src}
                    alt={ritual === w.name ? RITUAL_PHOTOS[w.name].alt : ""}
                    aria-hidden={ritual !== w.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className={`object-cover transition-[opacity,transform] duration-700 ease-out ${ritual === w.name ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"}`}
                  />
                ))}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#3A2430]/85 to-transparent p-5 pt-16 md:p-7 md:pt-20">
                  <p className="font-serif text-[24px] leading-tight md:text-[30px]">{ritual}</p>
                  <p className="mt-1 max-w-lg text-[14px] text-[#FAF1EE]/85">{world.note}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-px bg-[#FAF1EE]/15 sm:grid-cols-4">
                {RITUAL_WORLDS.map((w) => (
                  <button key={w.name} onClick={() => selectRitualWorld(w.name)} aria-pressed={ritual === w.name} className={`px-3 py-3 text-left text-[12.5px] leading-snug transition ${ritual === w.name ? "bg-[#A4505F] text-[#FFF8F5]" : "bg-[#3A2430] text-[#FAF1EE]/80 hover:bg-[#4A3140]"}`}>
                    {w.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Booking desk */}
            <div id="book" className="scroll-mt-20 bg-[#FAF1EE] text-[#3A2430] lg:col-span-5">
              <div className="p-5 sm:p-7">
                <div className="flex items-baseline justify-between border-b border-[#3A2430]/15 pb-4">
                  <div>
                    <h3 className="font-serif text-[26px] leading-tight">Your booking</h3>
                  </div>
                </div>

                {confirmation ? (
                  <div className="animate-fade-up py-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#6E4A5E] text-[#FAF1EE]"><Check className="h-5 w-5" /></span>
                    <h4 className="mt-4 font-serif text-[34px] leading-none">You&apos;re booked in.</h4>
                    <p className="mt-2 text-[14px] text-[#3A2430]/70">Our reception will confirm on WhatsApp shortly.</p>
                    <dl className="mt-6 divide-y divide-[#3A2430]/12 border-y border-[#3A2430]/15 font-mono text-[12px]">
                      {[
                        ["Booking code", confirmation.ref_code],
                        ["Treatment", confirmation.treatment_name],
                        ["Date · time", `${confirmation.appointment_date} · ${confirmation.time_slot}`],
                        ["Therapist", confirmation.therapist ?? "First available"],
                        ["Duration", `${confirmation.duration_min} min`],
                        ["Total", formatKsh(confirmation.total_ksh)],
                        ["Payment", confirmation.payment_option + (confirmation.depositKsh ? ` · deposit ${formatKsh(confirmation.depositKsh)}` : "")],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-[#3A2430]/55">{k}</dt><dd className="text-right">{v}</dd></div>
                      ))}
                    </dl>
                    <div className="mt-5 rounded-xl border border-[#3A2430]/12 bg-white/70 p-4 text-[13px] leading-relaxed text-[#3A2430]/80">
                      <p className="font-semibold text-[#3A2430]">What happens next</p>
                      <ul className="mt-1.5 space-y-1">
                        <li>1. Keep booking code <strong className="font-mono text-[#3A2430]">{confirmation.ref_code}</strong> handy.</li>
                        <li>2. Our reception will confirm on WhatsApp shortly, or you can message us directly below.</li>
                      </ul>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <a href={confirmation.whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-full inline-flex items-center gap-2 bg-[#6E4A5E] px-5 py-3 font-mono text-[13px] font-medium text-[#FAF1EE] transition-all hover:bg-[#57394A] active:scale-[0.98]">
                        <MessageCircle className="h-3.5 w-3.5" /> Confirm on WhatsApp
                      </a>
                      <button type="button" onClick={() => { setConfirmation(null); setBookStep(1); }} className="cursor-pointer rounded-full border border-[#3A2430]/25 px-5 py-3 font-mono text-[13px] font-medium transition-all hover:border-[#3A2430] active:scale-[0.98]">Book another</button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={submitBooking}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && bookStep === 1 && (e.target as HTMLElement).tagName !== "TEXTAREA" && (e.target as HTMLElement).tagName !== "BUTTON") {
                        e.preventDefault();
                        advanceBookStep();
                      }
                    }}
                    onInvalidCapture={(e) => {
                      if (bookStep === 2 && bookStep1Ref.current?.contains(e.target as Node)) {
                        e.preventDefault();
                        const target = e.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
                        setBookStep(1);
                        setTimeout(() => { target.reportValidity(); target.focus(); }, 0);
                      }
                    }}
                    className="mt-5 space-y-5"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[12px] font-medium text-[#3A2430]/70">
                        <span>Step {bookStep} of 2 · {bookStep === 1 ? "Treatment & time" : "Your details & confirm"}</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#3A2430]/10" role="progressbar" aria-valuenow={bookStep} aria-valuemin={1} aria-valuemax={2} aria-valuetext={`Step ${bookStep} of 2`}>
                        <div className="h-full bg-[#A4505F] transition-all duration-300" style={{ width: bookStep === 1 ? "35%" : "80%" }} />
                      </div>
                    </div>
                    <div ref={bookStep1Ref} className={bookStep === 1 ? "space-y-5" : "hidden"}>
                    <div>
                      <label className={labelCls} htmlFor="bk-treatment">Treatment</label>
                      <select id="bk-treatment" value={form.treatmentId} onChange={(e) => { const id = e.target.value; setForm((f) => ({ ...f, treatmentId: id })); const r = ritualForTreatment(id); if (r) setRitual(r); }} className={fieldCls}>
                        {CATEGORIES.map((c) => (
                          <optgroup key={c} label={c}>
                            {TREATMENTS.filter((t) => t.category === c).map((t) => <option key={t.id} value={t.id}>{t.name} · {t.durationMin} min · {formatKsh(t.priceKsh)}</option>)}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className={labelCls}>Extras</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {ADD_ONS.map((a) => {
                          const on = form.addOns.includes(a.id);
                          return (
                            <button type="button" key={a.id} onClick={() => setForm((f) => ({ ...f, addOns: on ? f.addOns.filter((x) => x !== a.id) : [...f.addOns, a.id] }))} className={`border px-3 py-1.5 text-[12px] transition ${on ? "border-[#A4505F] bg-[#A4505F] text-[#FFF8F5]" : "border-[#3A2430]/20 hover:border-[#A4505F]"}`}>
                              {on ? "✓ " : "+ "}{a.name} <span className="font-mono text-[10px] opacity-75">{formatKsh(a.priceKsh)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid gap-5 grid-cols-2">
                      <div className="min-w-0">
                        <label className={labelCls} htmlFor="bk-therapist">Therapist</label>
                        <select id="bk-therapist" value={form.therapist} onChange={(e) => setForm((f) => ({ ...f, therapist: e.target.value }))} className={fieldCls}>
                          {THERAPISTS.map((t) => <option key={t.id} value={t.id}>{t.id === "any" ? "First available senior" : t.name}</option>)}
                        </select>
                      </div>
                      <div className="min-w-0">
                        <label className={labelCls} htmlFor="bk-date">Date</label>
                        <input id="bk-date" type="date" required min={minDate} value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className={fieldCls} />
                      </div>
                    </div>

                    <div>
                      <span className={labelCls}>Time</span>
                      <div className="mt-2 grid grid-cols-4 gap-1.5">
                        {TIME_SLOTS.map((s) => (
                          <button type="button" key={s} onClick={() => setForm((f) => ({ ...f, slot: s }))} className={`border py-2 font-mono text-[12px] transition ${form.slot === s ? "border-[#3A2430] bg-[#3A2430] text-[#FAF1EE]" : "border-[#3A2430]/20 hover:border-[#3A2430]/60"}`}>{s}</button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className={labelCls}>Payment</span>
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        {PAYMENT_OPTIONS.map((p) => (
                          <button type="button" key={p} onClick={() => setForm((f) => ({ ...f, payment: p }))} className={`border px-3 py-2 text-[12px] transition ${form.payment === p ? "border-[#6E4A5E] bg-[#6E4A5E] text-[#FAF1EE]" : "border-[#3A2430]/20 hover:border-[#6E4A5E]"}`}>{p}</button>
                        ))}
                      </div>
                    </div>

                    <button type="button" onClick={advanceBookStep} data-step-next className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#A4505F] py-3.5 text-[14px] font-medium text-[#FFF8F5] transition-all hover:bg-[#8E404F] active:scale-[0.98] cursor-pointer">
                      Continue to your details <ArrowRight className="h-4 w-4" />
                    </button>
                    </div>
                    <div className={bookStep === 2 ? "space-y-5" : "hidden"}>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div><label className={labelCls} htmlFor="bk-name">Full name</label><input id="bk-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Your name" className={fieldCls} /></div>
                      <div><label className={labelCls} htmlFor="bk-phone">Phone / WhatsApp</label><input id="bk-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+254 7…" className={fieldCls} /></div>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div><label className={labelCls} htmlFor="bk-email">Email (optional)</label><input id="bk-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="you@example.com" className={fieldCls} /></div>
                      <div><label className={labelCls} htmlFor="bk-notes">Notes (optional)</label><input id="bk-notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Allergies, pressure…" className={fieldCls} /></div>
                    </div>

                    <div className="flex items-end justify-between border-t border-[#3A2430]/15 pt-4">
                      <div>
                        <p className="font-mono text-[13px] text-[#3A2430]/55 font-medium">Total · {duration} min</p>
                        <p className="mt-1 font-serif text-[34px] leading-none">{formatKsh(total)}</p>
                        {form.payment.startsWith("M-Pesa") && <p className="mt-1 font-mono text-[10px] text-[#6E4A5E]">30% deposit {formatKsh(total * 0.3)}</p>}
                      </div>
                      <p className="hidden text-right font-mono text-[10px] text-[#3A2430]/50 sm:block">{therapistName}</p>
                    </div>

                    {error && <p role="alert" className="border border-[#A4505F]/40 bg-[#A4505F]/10 px-3 py-2 text-[13px] text-[#A4505F]">{error}</p>}

                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => setBookStep(1)} className="min-h-[48px] rounded-full border border-[#3A2430]/25 px-5 text-[13.5px] font-medium text-[#3A2430] hover:border-[#3A2430] cursor-pointer">
                        ← Back
                      </button>
                      <button type="submit" disabled={submitting} className="flex min-h-[48px] flex-1 items-center justify-center gap-3 rounded-full bg-[#A4505F] py-3.5 font-mono text-[13px] text-[#FFF8F5] transition-all hover:bg-[#8E404F] active:scale-[0.98] disabled:opacity-60 font-medium cursor-pointer">
                        {submitting ? "Reserving…" : "Confirm reservation"} <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Tea garden full-bleed ───────── */}
      <section className="grain relative flex min-h-[70svh] items-end overflow-hidden bg-[#3A2430] text-[#FAF1EE] md:min-h-[86svh]">
        <Image src="/images/tea-garden.webp" alt="Shaded garden tea pavilion with linen daybeds in Gigiri" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#3A2430]/85 via-[#3A2430]/25 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-14 md:px-10 md:pb-20">
          <EditorialReveal className="grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <h2 className="font-serif text-[36px] leading-[1.08] md:text-[52px]">Stay for hibiscus and lemongrass tea.</h2>
            </div>
            <p className="max-w-md text-[14px] leading-relaxed text-[#FAF1EE]/80 md:col-span-5">
              After every treatment, the shaded pavilion in our Gigiri garden is yours — linen daybeds, stoneware tea and the sound of leaves. Stay as long as you like.
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── Memberships ───────── */}
      <section id="memberships" className="bg-[#FAF1EE] py-20 md:py-28">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <EditorialReveal className="grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <h2 className="font-serif text-[36px] leading-[1.08] md:text-[52px]">Memberships and gifts.</h2>
            </div>
            <button onClick={() => startMembership(GIFT_VOUCHERS[0].name, true)} className="rounded-full inline-flex w-fit items-center gap-3 border border-[#3A2430] px-5 py-3 font-mono text-[13px] transition hover:bg-[#3A2430] hover:text-[#FAF1EE] md:col-span-4 md:justify-self-end font-medium">
              Send a digital gift voucher <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </EditorialReveal>

          <div className="mt-12 grid gap-px border border-[#3A2430]/15 bg-[#3A2430]/15 md:grid-cols-3">
            {MEMBERSHIP_TIERS.map((tier, i) => (
              <EditorialReveal key={tier.id} delay={i * 90} className={`flex flex-col p-7 md:p-9 ${tier.featured ? "bg-[#3A2430] text-[#FAF1EE]" : "bg-[#FAF1EE]"}`}>
                <h3 className="font-serif text-[30px] leading-tight">{tier.name}</h3>
                {tier.featured && <p className="mt-1 text-[13px] text-[#E8A9B0]">Most popular</p>}
                <p className="mt-4 font-mono text-[14px]">{formatKsh(tier.monthlyKsh)} <span className="opacity-60">/ month</span></p>
                <ul className={`mt-6 flex-1 space-y-3 border-t pt-6 text-[14px] ${tier.featured ? "border-[#FAF1EE]/15 text-[#FAF1EE]/80" : "border-[#3A2430]/15 text-[#3A2430]/75"}`}>
                  {tier.includes.map((inc) => (
                    <li key={inc} className="flex gap-3"><span className={`mt-2 h-1 w-1 shrink-0 rounded-full ${tier.featured ? "bg-[#E8A9B0]" : "bg-[#A4505F]"}`} />{inc}</li>
                  ))}
                </ul>
                <button onClick={() => startMembership(tier.name)} className={`mt-8 flex items-center justify-between border px-4 py-3 font-mono text-[13px] transition font-medium ${tier.featured ? "border-[#FAF1EE]/40 hover:bg-[#FAF1EE] hover:text-[#3A2430]" : "border-[#3A2430]/30 hover:bg-[#3A2430] hover:text-[#FAF1EE]"}`}>
                  Join {tier.name} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </EditorialReveal>
            ))}
          </div>

          <EditorialReveal className="mt-10 grid border border-[#3A2430]/15 md:grid-cols-12">
            <div className="bg-[#6E4A5E] p-7 text-[#FAF1EE] md:col-span-4 md:p-9">
              <p className="font-mono text-[13px] text-[#FAF1EE]/70 font-medium">Digital gift vouchers</p>
              <p className="mt-4 font-serif text-[36px] leading-[1]">Give someone the gift of stillness.</p>
              <ul className="mt-6 space-y-2 font-mono text-[12px] text-[#FAF1EE]/85">
                {GIFT_VOUCHERS.map((v) => <li key={v.name} className="flex justify-between border-b border-[#FAF1EE]/15 pb-2"><span>{v.name.replace("Gift Voucher — ", "")}</span><span>{v.valueKsh ? formatKsh(v.valueKsh) : "From KSh 1,000"}</span></li>)}
              </ul>
            </div>
            <div id="membership-enquiry" className="scroll-mt-24 p-7 md:col-span-8 md:p-9">
              {memberDone ? (
                <div className="animate-fade-up">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#6E4A5E] text-[#FAF1EE]"><Check className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-serif text-[32px] leading-none">Thank you — request received.</h3>
                  <p className="mt-2 text-[14px] text-[#3A2430]/70">Reference <span className="font-mono">{memberDone.ref_code}</span> · {memberDone.tier_name}. Our team will be in touch.</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <a href={memberDone.whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-full inline-flex items-center gap-2 bg-[#6E4A5E] px-5 py-3 font-mono text-[13px] text-[#FAF1EE] font-medium"><MessageCircle className="h-3.5 w-3.5" /> Continue on WhatsApp</a>
                    <button onClick={() => setMemberDone(null)} className="border border-[#3A2430]/25 px-5 py-3 font-mono text-[13px] font-medium ">New request</button>
                  </div>
                </div>
              ) : (
                <form onSubmit={submitMembership}>
                  <p className="font-mono text-[13px] text-[#A4505F] font-medium">Membership &amp; gift enquiry</p>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className={labelCls} htmlFor="m-tier">Membership or voucher</label>
                      <select id="m-tier" value={memberForm.tier} onChange={(e) => setMemberForm((m) => ({ ...m, tier: e.target.value }))} className={fieldCls}>
                        <optgroup label="Memberships">{MEMBERSHIP_TIERS.map((t) => <option key={t.id}>{t.name}</option>)}</optgroup>
                        <optgroup label="Gift vouchers">{GIFT_VOUCHERS.map((v) => <option key={v.name}>{v.name}</option>)}</optgroup>
                      </select>
                    </div>
                    {memberForm.tier === "Gift Voucher — Custom Amount" ? (
                      <div><label className={labelCls} htmlFor="m-amount">Voucher amount (KSh)</label><input id="m-amount" type="number" min={1000} value={memberForm.amount} onChange={(e) => setMemberForm((m) => ({ ...m, amount: e.target.value }))} placeholder="10000" className={fieldCls} /></div>
                    ) : (
                      <div><label className={labelCls} htmlFor="m-recipient">Recipient (for gifts)</label><input id="m-recipient" value={memberForm.recipient} onChange={(e) => setMemberForm((m) => ({ ...m, recipient: e.target.value }))} placeholder="Optional" className={fieldCls} /></div>
                    )}
                    <div><label className={labelCls} htmlFor="m-name">Your name</label><input id="m-name" value={memberForm.name} onChange={(e) => setMemberForm((m) => ({ ...m, name: e.target.value }))} className={fieldCls} /></div>
                    <div><label className={labelCls} htmlFor="m-phone">Phone / WhatsApp</label><input id="m-phone" value={memberForm.phone} onChange={(e) => setMemberForm((m) => ({ ...m, phone: e.target.value }))} className={fieldCls} /></div>
                    <div><label className={labelCls} htmlFor="m-email">Email (optional)</label><input id="m-email" type="email" value={memberForm.email} onChange={(e) => setMemberForm((m) => ({ ...m, email: e.target.value }))} className={fieldCls} /></div>
                    <div><label className={labelCls} htmlFor="m-msg">Message (optional)</label><input id="m-msg" value={memberForm.message} onChange={(e) => setMemberForm((m) => ({ ...m, message: e.target.value }))} className={fieldCls} /></div>
                  </div>
                  {memberError && <p role="alert" className="mt-4 text-[13px] text-[#A4505F]">{memberError}</p>}
                  <button type="submit" disabled={memberBusy} className="rounded-full mt-6 inline-flex items-center gap-3 bg-[#3A2430] px-6 py-3.5 font-mono text-[13px] text-[#FAF1EE] transition hover:bg-[#A4505F] disabled:opacity-60 font-medium">
                    {memberBusy ? "Sending…" : "Send request"} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── Visit + Footer ───────── */}
      <footer id="visit" className="candle-glow bg-[#3A2430] text-[#FAF1EE]">
        <div className="mx-auto max-w-[1440px] px-5 pt-20 md:px-10">
          <div className="grid gap-10 border-b border-[#FAF1EE]/15 pb-14 md:grid-cols-12">
            <div className="md:col-span-5">
              <h2 className="font-serif text-[36px] leading-[1.08] md:text-[52px]">{BRAND.address}</h2>
              <p className="mt-4 text-[14px] text-[#FAF1EE]/65">{BRAND.hours} · Complimentary parking for guests</p>
            </div>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:col-span-7 lg:grid-cols-[1.5fr_1fr_1.2fr]">
              <div>
                <p className="font-mono text-[13px] text-[#FAF1EE]/50 font-medium">Contact</p>
                <a href={`https://wa.me/${BRAND.whatsappDigits}`} target="_blank" rel="noopener noreferrer" className="mt-3 block font-mono text-[13px] hover:text-[#E8A9B0]">{BRAND.whatsapp}</a>
                <a href={`mailto:${BRAND.email}`} className="mt-1 block whitespace-nowrap text-[13px] text-[#FAF1EE]/80 hover:text-[#E8A9B0]">{BRAND.email}</a>
              </div>
              <div>
                <p className="font-mono text-[13px] text-[#FAF1EE]/50] font-medium">Explore</p>
                <div className="mt-3 flex flex-col gap-1 text-[13px] text-[#FAF1EE]/80">
                  {NAV.map((n) => <a key={n.href} href={n.href} className="hover:text-[#E8A9B0]">{n.label}</a>)}
                </div>
              </div>
              <div>
                <p className="font-mono text-[13px] text-[#FAF1EE]/50 font-medium">Help</p>
                <button onClick={() => setConciergeOpen(true)} className="mt-3 flex items-center gap-2 border border-[#FAF1EE]/25 px-3 py-2 font-mono text-[13px] transition hover:border-[#E8A9B0] font-medium">
                  <MessageCircle className="h-3.5 w-3.5" /> Ask a question
                </button>
                <Link href="/admin" className="mt-3 block font-mono text-[13px] text-[#FAF1EE]/50 hover:text-[#E8A9B0] font-medium">Staff login</Link>
              </div>
            </div>
          </div>
          <div className="overflow-hidden py-8 md:py-12">
            <p className="whitespace-nowrap font-serif text-[20vw] leading-[0.9] tracking-[-0.04em] text-[#FAF1EE] md:text-[14vw]">Sora</p>
          </div>
          <div className="flex flex-col gap-2 border-t border-[#FAF1EE]/15 py-5 font-mono text-[13px] text-[#FAF1EE]/45 sm:flex-row sm:justify-between font-medium">
            <span>© 2026 Sora Sanctuary Nairobi</span>
            <span>Website by Origin Technologies</span>
          </div>
        </div>
      </footer>

      <MobileStickyCta hidden={conciergeOpen} />
      <AiConcierge open={conciergeOpen} onClose={() => setConciergeOpen(false)} onAction={onConciergeAction} />
    </div>
  );
}
