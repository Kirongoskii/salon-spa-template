"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Menu, Sparkles, X, MessageCircle } from "lucide-react";
import {
  ADD_ONS, BRAND, CATEGORIES, GIFT_VOUCHERS, MEMBERSHIP_TIERS, PAYMENT_OPTIONS, RITUAL_WORLDS, THERAPISTS, TIME_SLOTS, TREATMENTS,
  formatKsh, ritualForTreatment, type Category, type PaymentOption, type RitualWorld,
} from "@/data/spa";
import type { ConciergeAction } from "@/app/api/concierge/route";
import EditorialReveal from "@/components/EditorialReveal";
import AiConcierge from "@/components/AiConcierge";

const SanctuarySculpture3D = dynamic(() => import("@/components/SanctuarySculpture3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-32 w-32 rounded-full border border-[#F3EDE4]/15 animate-breathe" />
    </div>
  ),
});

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
  { href: "#rituals", label: "Rituals" },
  { href: "#menu", label: "Menu" },
  { href: "#sanctuary", label: "Sanctuary" },
  { href: "#memberships", label: "Memberships" },
  { href: "#visit", label: "Visit" },
];

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function SoraExperience() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [category, setCategory] = useState<Category | "All">("All");
  const [ritual, setRitual] = useState<RitualWorld>("Deep Tissue & Basalt Stone");

  const [form, setForm] = useState<BookingForm>({
    treatmentId: "basalt-stone", addOns: [], therapist: "any", date: "", slot: "11:00", payment: "M-Pesa 30% Deposit", name: "", phone: "", email: "", notes: "",
  });
  const [quick, setQuick] = useState({ treatmentId: "basalt-stone", therapist: "any", date: "" });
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

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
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
      if (!res.ok) throw new Error(data.error || "Could not reserve your ritual.");
      setConfirmation({ ...data.appointment, whatsappUrl: data.whatsappUrl, depositKsh: data.depositKsh });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reserve your ritual.");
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

  const fieldCls = "w-full appearance-none border-0 border-b border-[#1C1618]/25 bg-transparent px-0 py-2.5 text-[14px] text-[#1C1618] placeholder:text-[#1C1618]/35 focus:border-[#9C5B46] focus:outline-none";
  const labelCls = "block font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1618]/55";

  return (
    <div className="relative bg-[#F3EDE4]">
      {/* ───────── Header ───────── */}
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? "border-b border-[#F3EDE4]/10 bg-[#1C1618]/92 backdrop-blur-md" : "bg-gradient-to-b from-[#1C1618]/70 to-transparent"}`}>
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:h-[72px] md:px-10">
          <a href="#top" className="flex items-baseline gap-2 text-[#F3EDE4]">
            <span className="font-serif text-[26px] italic leading-none tracking-tight md:text-[30px]">Sora</span>
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.32em] text-[#F3EDE4]/70 sm:inline">Sanctuary · Nairobi</span>
          </a>
          <nav className="hidden items-center gap-7 lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="group relative font-mono text-[11px] uppercase tracking-[0.22em] text-[#F3EDE4]/80 transition hover:text-[#F3EDE4]">
                {n.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-[#C98A72] transition-transform duration-500 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 md:gap-3">
            <button onClick={() => setConciergeOpen(true)} className="flex items-center gap-2 border border-[#F3EDE4]/30 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F3EDE4] transition hover:border-[#C98A72] hover:bg-[#F3EDE4]/5 md:px-4">
              <Sparkles className="h-3.5 w-3.5 text-[#C98A72]" />
              <span className="hidden sm:inline">AI Concierge</span>
              <span className="sm:hidden">AI</span>
            </button>
            <a href="#book" className="hidden bg-[#9C5B46] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F9F3EC] transition hover:bg-[#b56a52] md:inline-block">Reserve</a>
            <button onClick={() => setMobileNav((v) => !v)} aria-label="Menu" className="flex h-9 w-9 items-center justify-center border border-[#F3EDE4]/30 text-[#F3EDE4] lg:hidden">
              {mobileNav ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {mobileNav && (
          <div className="border-t border-[#F3EDE4]/10 bg-[#1C1618] px-5 py-4 lg:hidden">
            <div className="flex flex-col divide-y divide-[#F3EDE4]/10">
              {[...NAV, { href: "#book", label: "Reserve a ritual" }].map((n) => (
                <a key={n.href} href={n.href} onClick={() => setMobileNav(false)} className="flex items-center justify-between py-3 font-serif text-2xl text-[#F3EDE4]">
                  {n.label} <ArrowUpRight className="h-4 w-4 text-[#C98A72]" />
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ───────── Hero ───────── */}
      <section id="top" className="grain relative flex min-h-[100svh] flex-col overflow-hidden bg-[#1C1618] text-[#F3EDE4]">
        <div className="absolute inset-0">
          <Image src="/images/hero-sanctuary.webp" alt="Limewash arches and a dark stone soaking basin inside Sora Sanctuary" fill priority sizes="100vw" className="animate-kenburns object-cover object-[62%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1C1618]/88 via-[#1C1618]/55 to-[#1C1618]/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1618]/90 via-transparent to-[#1C1618]/40" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-5 pb-6 pt-24 md:justify-center md:px-10 md:pb-8 md:pt-24 [@media(min-width:900px)_and_(max-height:640px)]:pb-5">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="animate-fade-up flex items-center gap-3">
                <span className="h-px w-10 bg-[#C98A72] animate-line" />
                <span className="font-mono text-[10px] uppercase tracking-[0.32em] text-[#F3EDE4]/80">Holistic Spa · Hair Atelier · Gigiri</span>
              </div>
              <h1 className="animate-fade-up-1 mt-4 font-serif text-[52px] leading-[0.9] tracking-[-0.02em] sm:text-[72px] md:mt-5 md:text-[92px] lg:text-[108px] [@media(min-width:900px)_and_(max-height:640px)]:!text-[60px]">
                Stillness,
                <br />
                <span className="italic text-[#E9CDBB]">sculpted</span> in stone
                <br className="hidden sm:block" /> <span className="sm:hidden"> </span>&amp; steam.
              </h1>
              <p className="animate-fade-up-2 mt-5 max-w-xl [@media(min-width:900px)_and_(max-height:640px)]:mt-3 text-[14px] leading-relaxed text-[#F3EDE4]/80 md:text-[16px]">
                A candlelit sanctuary of warm limewash, basalt and botanical oils — where unhurried rituals restore the body, the skin and the quiet in between.
              </p>
              <div className="animate-fade-up-3 mt-6 flex flex-wrap items-center gap-3 [@media(min-width:900px)_and_(max-height:640px)]:mt-4">
                <a href="#book" className="group inline-flex items-center gap-3 bg-[#F3EDE4] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#1C1618] transition hover:bg-[#E9CDBB]">
                  Reserve a ritual <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </a>
                <a href="#menu" className="inline-flex items-center gap-3 border border-[#F3EDE4]/40 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F3EDE4] transition hover:border-[#F3EDE4]">
                  Explore the menu
                </a>
              </div>
            </div>
            <div className="animate-fade-up-3 hidden lg:col-span-4 lg:flex lg:justify-end">
              <div className="w-[260px] border border-[#F3EDE4]/20 bg-[#1C1618]/35 p-5 backdrop-blur-sm">
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#C98A72]">Signature ritual · 01</p>
                <p className="mt-3 font-serif text-[28px] leading-[1.05]">Deep Tissue &amp; Basalt Stone</p>
                <div className="mt-4 flex items-center justify-between border-t border-[#F3EDE4]/15 pt-3 font-mono text-[11px] text-[#F3EDE4]/80">
                  <span>90 min</span><span>{formatKsh(12500)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Ritual Booking Bar */}
          <div className="animate-fade-up-3 mt-7 border border-[#F3EDE4]/20 bg-[#1C1618]/70 backdrop-blur-md md:mt-10 [@media(min-width:900px)_and_(max-height:640px)]:mt-5">
            <div className="grid grid-cols-2 divide-[#F3EDE4]/15 md:grid-cols-[1.4fr_1.2fr_1fr_auto] md:divide-x">
              <label className="relative col-span-2 border-b border-[#F3EDE4]/15 px-4 py-2.5 md:col-span-1 md:border-b-0 md:py-3">
                <span className="block font-mono text-[9px] uppercase tracking-[0.26em] text-[#C98A72]">Ritual</span>
                <select value={quick.treatmentId} onChange={(e) => setQuick((q) => ({ ...q, treatmentId: e.target.value }))} className="mt-0.5 w-full appearance-none bg-transparent pr-6 text-[13px] text-[#F3EDE4] focus:outline-none [&>option]:text-[#1C1618]">
                  {TREATMENTS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#F3EDE4]/60" />
              </label>
              <label className="relative border-r border-[#F3EDE4]/15 px-4 py-2.5 md:border-r-0 md:py-3">
                <span className="block font-mono text-[9px] uppercase tracking-[0.26em] text-[#C98A72]">Therapist</span>
                <select value={quick.therapist} onChange={(e) => setQuick((q) => ({ ...q, therapist: e.target.value }))} className="mt-0.5 w-full appearance-none bg-transparent pr-6 text-[13px] text-[#F3EDE4] focus:outline-none [&>option]:text-[#1C1618]">
                  {THERAPISTS.map((t) => <option key={t.id} value={t.id}>{t.id === "any" ? "First available" : t.name}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#F3EDE4]/60" />
              </label>
              <label className="px-4 py-2.5 md:py-3">
                <span className="block font-mono text-[9px] uppercase tracking-[0.26em] text-[#C98A72]">Date</span>
                <input type="date" min={minDate} value={quick.date} onChange={(e) => setQuick((q) => ({ ...q, date: e.target.value }))} className="mt-0.5 w-full bg-transparent text-[13px] text-[#F3EDE4] [color-scheme:dark] focus:outline-none" />
              </label>
              <button onClick={applyQuick} className="col-span-2 flex items-center justify-center gap-2 bg-[#9C5B46] px-7 py-3.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#F9F3EC] transition hover:bg-[#b56a52] md:col-span-1">
                Reserve spot <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Marquee ───────── */}
      <div className="overflow-hidden border-y border-[#F3EDE4]/10 bg-[#1C1618] py-4 text-[#F3EDE4]">
        <div className="animate-marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {["Basalt Stone Rituals", "Botanical Facials", "Scalp & Hair Atelier", "Garden Tea Pavilion", "Bridal Preparation", "Couples Suite", "Post-Flight Recovery"].map((w) => (
                <span key={w} className="flex items-center gap-8 pr-8">
                  <span className="font-serif text-[26px] italic leading-none text-[#F3EDE4]/85 md:text-[34px]">{w}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#9C5B46]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ───────── Philosophy / Rituals index ───────── */}
      <section id="rituals" className="relative bg-[#F3EDE4] py-20 md:py-28">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <EditorialReveal className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#9C5B46]">01 — Philosophy</p>
              <p className="mt-6 max-w-xs text-[14px] leading-relaxed text-[#1C1618]/70">
                Sora means <em className="font-serif text-[17px]">sky</em> in Japanese. Our sanctuary is built around slowness: warm stone underfoot, limewash that breathes, and therapists who never watch the clock.
              </p>
            </div>
            <h2 className="font-serif text-[44px] leading-[0.95] tracking-[-0.015em] md:col-span-8 md:text-[76px]">
              Four ritual worlds, <span className="italic text-[#9C5B46]">one</span> unhurried sanctuary.
            </h2>
          </EditorialReveal>

          <div className="mt-14 grid gap-px border border-[#1C1618]/15 bg-[#1C1618]/15 md:grid-cols-12">
            <EditorialReveal className="relative min-h-[320px] bg-[#F3EDE4] md:col-span-5 md:min-h-[560px]">
              <Image src="/images/ritual-massage.webp" alt="Amber botanical oils, basalt stones and linen on travertine" fill sizes="(max-width: 768px) 100vw, 42vw" className="object-cover" />
              <div className="absolute bottom-0 left-0 bg-[#F3EDE4] px-5 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#1C1618]/70">Marula · Baobab · Rosemary</p>
              </div>
            </EditorialReveal>
            <div className="bg-[#F3EDE4] md:col-span-7">
              {RITUAL_WORLDS.map((w, i) => {
                const t = TREATMENTS.find((x) => x.id === w.treatmentId)!;
                return (
                  <EditorialReveal key={w.name} delay={i * 80}>
                    <button onClick={() => { selectRitualWorld(w.name); scrollTo("sanctuary"); }} className="group grid w-full grid-cols-[auto_1fr_auto] items-start gap-5 border-b border-[#1C1618]/15 px-5 py-6 text-left transition-colors duration-500 hover:bg-[#E8DFD2] md:px-8 md:py-8">
                      <span className="font-mono text-[12px] text-[#9C5B46]">0{i + 1}</span>
                      <span>
                        <span className="block font-serif text-[30px] leading-[1] transition-transform duration-500 group-hover:translate-x-2 md:text-[42px]">{w.name}</span>
                        <span className="mt-2 block max-w-lg text-[13px] leading-relaxed text-[#1C1618]/65">{w.note}</span>
                      </span>
                      <span className="flex flex-col items-end gap-2">
                        <span className="font-mono text-[11px] text-[#1C1618]/70">{t.durationMin} min</span>
                        <span className="font-mono text-[11px]">{formatKsh(t.priceKsh)}</span>
                        <ArrowUpRight className="mt-2 h-4 w-4 text-[#9C5B46] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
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
      <section id="menu" className="candle-glow relative bg-[#1C1618] py-20 text-[#F3EDE4] md:py-28">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <EditorialReveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#C98A72]">02 — Treatment &amp; Salon Menu</p>
              <h2 className="mt-4 font-serif text-[48px] leading-[0.92] md:text-[84px]">The ritual <span className="italic">ledger</span></h2>
            </div>
            <p className="max-w-sm text-[14px] leading-relaxed text-[#F3EDE4]/65">Transparent pricing in Kenyan Shillings. Every ritual includes herbal tea in the garden pavilion and use of the warm soaking basin.</p>
          </EditorialReveal>

          <div className="scrollbar-none mt-10 flex gap-2 overflow-x-auto border-b border-[#F3EDE4]/15 pb-4">
            {(["All", ...CATEGORIES] as (Category | "All")[]).map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={`shrink-0 border px-4 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition ${category === c ? "border-[#9C5B46] bg-[#9C5B46] text-[#F9F3EC]" : "border-[#F3EDE4]/20 text-[#F3EDE4]/75 hover:border-[#F3EDE4]/60"}`}>
                {c}
              </button>
            ))}
          </div>

          <div className="mt-2 grid md:grid-cols-2 md:gap-x-14">
            {filtered.map((t, i) => (
              <EditorialReveal key={t.id} delay={(i % 2) * 60} className="group border-b border-[#F3EDE4]/12 py-5 md:py-6">
                <div className="flex items-baseline gap-3">
                  <h3 className="font-serif text-[24px] leading-tight md:text-[28px]">
                    {t.name}
                    {t.signature && <span className="ml-2 align-middle font-mono text-[9px] uppercase tracking-[0.2em] text-[#C98A72]">Signature</span>}
                  </h3>
                  <span className="mx-1 hidden flex-1 border-b border-dotted border-[#F3EDE4]/30 sm:block" />
                  <span className="ml-auto shrink-0 font-mono text-[13px] tabular-nums sm:ml-0">{formatKsh(t.priceKsh)}</span>
                </div>
                <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-[#F3EDE4]/60">{t.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F3EDE4]/50">{t.category} · {t.durationMin} min</span>
                  <button onClick={() => chooseTreatment(t.id)} className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C98A72] transition hover:text-[#E9CDBB]">
                    Select for booking <ArrowRight className="h-3 w-3 transition group-hover:translate-x-1" />
                  </button>
                </div>
              </EditorialReveal>
            ))}
          </div>

          <EditorialReveal className="mt-14 grid gap-px border border-[#F3EDE4]/15 bg-[#F3EDE4]/15 md:grid-cols-4">
            <div className="bg-[#1C1618] p-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#C98A72]">Enhancements</p>
              <p className="mt-3 font-serif text-[28px] leading-tight">Add to any ritual</p>
            </div>
            {ADD_ONS.map((a) => (
              <div key={a.id} className="bg-[#1C1618] p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-serif text-[22px]">{a.name}</p>
                  <p className="font-mono text-[12px]">+{formatKsh(a.priceKsh)}</p>
                </div>
                <p className="mt-2 text-[13px] text-[#F3EDE4]/60">{a.description}</p>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F3EDE4]/45">+{a.durationMin} min</p>
              </div>
            ))}
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── Hair Atelier spread ───────── */}
      <section className="relative bg-[#F3EDE4]">
        <div className="mx-auto grid max-w-[1440px] md:grid-cols-12">
          <EditorialReveal className="flex flex-col justify-center px-5 py-16 md:col-span-5 md:px-10 md:py-24">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#4E6154]">03 — The Hair Atelier</p>
            <h2 className="mt-4 font-serif text-[46px] leading-[0.94] md:text-[72px]">Hair care, treated as a <span className="italic text-[#9C5B46]">ritual.</span></h2>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[#1C1618]/70">
              Walnut-framed mirrors, aged brass and warm plaster light. Our creative director Faith M. pairs couture cutting with rosemary scalp steam and restorative massage — healthy hair begins at the root.
            </p>
            <div className="mt-8 grid grid-cols-3 divide-x divide-[#1C1618]/15 border-y border-[#1C1618]/15">
              {[["12", "years directing"], ["4", "senior stylists"], ["75", "min scalp ritual"]].map(([n, l]) => (
                <div key={l} className="px-3 py-4 first:pl-0">
                  <p className="font-serif text-[38px] leading-none">{n}</p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#1C1618]/55">{l}</p>
                </div>
              ))}
            </div>
            <button onClick={() => { setCategory("Hair Atelier"); scrollTo("menu"); }} className="mt-8 inline-flex w-fit items-center gap-3 border-b border-[#1C1618] pb-1 font-mono text-[11px] uppercase tracking-[0.22em]">
              View atelier menu <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </EditorialReveal>
          <EditorialReveal delay={120} className="relative min-h-[360px] md:col-span-7 md:min-h-[680px]">
            <Image src="/images/hair-atelier.webp" alt="Walnut mirrors and brass basins in the Sora hair atelier" fill sizes="(max-width: 768px) 100vw, 58vw" className="object-cover" />
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── 3D Sanctuary + Booking ───────── */}
      <section id="sanctuary" className="candle-glow relative overflow-hidden bg-[#1C1618] text-[#F3EDE4]">
        <div className="mx-auto max-w-[1440px] px-5 pb-20 pt-20 md:px-10 md:pb-28 md:pt-28">
          <EditorialReveal className="grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#C98A72]">04 — Sanctuary Sculpture · Reserve</p>
              <h2 className="mt-4 font-serif text-[46px] leading-[0.92] md:text-[80px]">Choose your ritual. <span className="italic text-[#E9CDBB]">Watch the water answer.</span></h2>
            </div>
            <p className="text-[14px] leading-relaxed text-[#F3EDE4]/65 md:col-span-4">
              Our sculptural stone-and-water study shifts its light, ripple cadence and elevation with each ritual world — and stays in step with your booking.
            </p>
          </EditorialReveal>

          <div className="mt-12 grid gap-px border border-[#F3EDE4]/15 bg-[#F3EDE4]/15 lg:grid-cols-12">
            {/* 3D stage */}
            <div className="relative bg-[#171214] lg:col-span-7">
              <div className="relative h-[380px] sm:h-[460px] lg:h-full lg:min-h-[720px]">
                <SanctuarySculpture3D ritual={ritual} />
                <div className="pointer-events-none absolute left-5 top-5">
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#F3EDE4]/50">Ritual world</p>
                  <p className="mt-1 font-serif text-[26px] italic leading-none md:text-[32px]">{ritual}</p>
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#C98A72]">{world.mood}</p>
                </div>
                <p className="pointer-events-none absolute right-5 top-5 hidden font-mono text-[9px] uppercase tracking-[0.24em] text-[#F3EDE4]/40 sm:block">Drag to orbit</p>
                <div className="absolute inset-x-3 bottom-3 grid grid-cols-2 gap-px bg-[#F3EDE4]/15 sm:grid-cols-4">
                  {RITUAL_WORLDS.map((w, i) => (
                    <button key={w.name} onClick={() => selectRitualWorld(w.name)} className={`px-3 py-2.5 text-left transition ${ritual === w.name ? "bg-[#9C5B46] text-[#F9F3EC]" : "bg-[#1C1618]/85 text-[#F3EDE4]/75 backdrop-blur hover:bg-[#271F22]"}`}>
                      <span className="block font-mono text-[9px] tracking-[0.2em] opacity-70">0{i + 1}</span>
                      <span className="mt-0.5 block text-[11px] leading-tight">{w.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Booking desk */}
            <div id="book" className="scroll-mt-20 bg-[#F3EDE4] text-[#1C1618] lg:col-span-5">
              <div className="p-5 sm:p-7">
                <div className="flex items-baseline justify-between border-b border-[#1C1618]/15 pb-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#9C5B46]">Booking desk</p>
                    <h3 className="mt-1 font-serif text-[32px] leading-none">Reserve your ritual</h3>
                  </div>
                  <span className="font-mono text-[10px] text-[#1C1618]/50">SSR-····</span>
                </div>

                {confirmation ? (
                  <div className="animate-fade-up py-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#4E6154] text-[#F3EDE4]"><Check className="h-5 w-5" /></span>
                    <h4 className="mt-4 font-serif text-[34px] leading-none">Your ritual is reserved.</h4>
                    <p className="mt-2 text-[14px] text-[#1C1618]/70">Our reception will confirm on WhatsApp shortly.</p>
                    <dl className="mt-6 divide-y divide-[#1C1618]/12 border-y border-[#1C1618]/15 font-mono text-[12px]">
                      {[
                        ["Booking code", confirmation.ref_code],
                        ["Ritual", confirmation.treatment_name],
                        ["Date · time", `${confirmation.appointment_date} · ${confirmation.time_slot}`],
                        ["Therapist", confirmation.therapist ?? "First available"],
                        ["Duration", `${confirmation.duration_min} min`],
                        ["Total", formatKsh(confirmation.total_ksh)],
                        ["Payment", confirmation.payment_option + (confirmation.depositKsh ? ` · deposit ${formatKsh(confirmation.depositKsh)}` : "")],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-[#1C1618]/55">{k}</dt><dd className="text-right">{v}</dd></div>
                      ))}
                    </dl>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <a href={confirmation.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#4E6154] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F3EDE4]">
                        <MessageCircle className="h-3.5 w-3.5" /> Confirm on WhatsApp
                      </a>
                      <button onClick={() => setConfirmation(null)} className="border border-[#1C1618]/25 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em]">Book another</button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={submitBooking} className="mt-5 space-y-5">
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
                      <span className={labelCls}>Enhancements</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {ADD_ONS.map((a) => {
                          const on = form.addOns.includes(a.id);
                          return (
                            <button type="button" key={a.id} onClick={() => setForm((f) => ({ ...f, addOns: on ? f.addOns.filter((x) => x !== a.id) : [...f.addOns, a.id] }))} className={`border px-3 py-1.5 text-[12px] transition ${on ? "border-[#9C5B46] bg-[#9C5B46] text-[#F9F3EC]" : "border-[#1C1618]/20 hover:border-[#9C5B46]"}`}>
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
                        <input id="bk-date" type="date" min={minDate} value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className={fieldCls} />
                      </div>
                    </div>

                    <div>
                      <span className={labelCls}>Nairobi time (EAT)</span>
                      <div className="mt-2 grid grid-cols-4 gap-1.5">
                        {TIME_SLOTS.map((s) => (
                          <button type="button" key={s} onClick={() => setForm((f) => ({ ...f, slot: s }))} className={`border py-2 font-mono text-[12px] transition ${form.slot === s ? "border-[#1C1618] bg-[#1C1618] text-[#F3EDE4]" : "border-[#1C1618]/20 hover:border-[#1C1618]/60"}`}>{s}</button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className={labelCls}>Payment</span>
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        {PAYMENT_OPTIONS.map((p) => (
                          <button type="button" key={p} onClick={() => setForm((f) => ({ ...f, payment: p }))} className={`border px-3 py-2 text-[12px] transition ${form.payment === p ? "border-[#4E6154] bg-[#4E6154] text-[#F3EDE4]" : "border-[#1C1618]/20 hover:border-[#4E6154]"}`}>{p}</button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div><label className={labelCls} htmlFor="bk-name">Full name</label><input id="bk-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Your name" className={fieldCls} /></div>
                      <div><label className={labelCls} htmlFor="bk-phone">Phone / WhatsApp</label><input id="bk-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+254 7…" className={fieldCls} /></div>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div><label className={labelCls} htmlFor="bk-email">Email (optional)</label><input id="bk-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="you@example.com" className={fieldCls} /></div>
                      <div><label className={labelCls} htmlFor="bk-notes">Notes (optional)</label><input id="bk-notes" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Allergies, pressure…" className={fieldCls} /></div>
                    </div>

                    <div className="flex items-end justify-between border-t border-[#1C1618]/15 pt-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1C1618]/55">Total · {duration} min</p>
                        <p className="mt-1 font-serif text-[34px] leading-none">{formatKsh(total)}</p>
                        {form.payment.startsWith("M-Pesa") && <p className="mt-1 font-mono text-[10px] text-[#4E6154]">30% deposit {formatKsh(total * 0.3)}</p>}
                      </div>
                      <p className="hidden text-right font-mono text-[10px] text-[#1C1618]/50 sm:block">{therapistName}</p>
                    </div>

                    {error && <p role="alert" className="border border-[#9C5B46]/40 bg-[#9C5B46]/10 px-3 py-2 text-[13px] text-[#9C5B46]">{error}</p>}

                    <button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-3 bg-[#9C5B46] py-4 font-mono text-[11px] uppercase tracking-[0.24em] text-[#F9F3EC] transition hover:bg-[#b56a52] disabled:opacity-60">
                      {submitting ? "Reserving…" : "Confirm reservation"} <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Tea garden full-bleed ───────── */}
      <section className="grain relative flex min-h-[70svh] items-end overflow-hidden bg-[#1C1618] text-[#F3EDE4] md:min-h-[86svh]">
        <Image src="/images/tea-garden.webp" alt="Shaded garden tea pavilion with linen daybeds in Gigiri" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1618]/85 via-[#1C1618]/25 to-transparent" />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-14 md:px-10 md:pb-20">
          <EditorialReveal className="grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#E9CDBB]">05 — The Garden Pavilion</p>
              <h2 className="mt-4 font-serif text-[46px] leading-[0.92] md:text-[84px]">Linger over <span className="italic">hibiscus</span><br className="hidden md:block" /> &amp; lemongrass tea.</h2>
            </div>
            <p className="max-w-md text-[14px] leading-relaxed text-[#F3EDE4]/80 md:col-span-5">
              After every ritual, the shaded pavilion in our Gigiri garden is yours — linen daybeds, stoneware tea and the sound of leaves. Stay as long as you like.
            </p>
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── Memberships ───────── */}
      <section id="memberships" className="bg-[#F3EDE4] py-20 md:py-28">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10">
          <EditorialReveal className="grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#9C5B46]">06 — Memberships &amp; Gifting</p>
              <h2 className="mt-4 font-serif text-[46px] leading-[0.92] md:text-[80px]">A standing invitation <span className="italic text-[#9C5B46]">to return.</span></h2>
            </div>
            <button onClick={() => startMembership(GIFT_VOUCHERS[0].name, true)} className="inline-flex w-fit items-center gap-3 border border-[#1C1618] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em] transition hover:bg-[#1C1618] hover:text-[#F3EDE4] md:col-span-4 md:justify-self-end">
              Send a digital gift voucher <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </EditorialReveal>

          <div className="mt-12 grid gap-px border border-[#1C1618]/15 bg-[#1C1618]/15 md:grid-cols-3">
            {MEMBERSHIP_TIERS.map((tier, i) => (
              <EditorialReveal key={tier.id} delay={i * 90} className={`flex flex-col p-7 md:p-9 ${tier.featured ? "bg-[#1C1618] text-[#F3EDE4]" : "bg-[#F3EDE4]"}`}>
                <div className="flex items-center justify-between">
                  <span className={`font-mono text-[11px] ${tier.featured ? "text-[#C98A72]" : "text-[#9C5B46]"}`}>0{i + 1}</span>
                  {tier.featured && <span className="border border-[#C98A72]/60 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#C98A72]">Most loved</span>}
                </div>
                <h3 className="mt-6 font-serif text-[38px] leading-none">{tier.name}</h3>
                <p className="mt-4 font-mono text-[14px]">{formatKsh(tier.monthlyKsh)} <span className="opacity-60">/ month</span></p>
                <ul className={`mt-6 flex-1 space-y-3 border-t pt-6 text-[14px] ${tier.featured ? "border-[#F3EDE4]/15 text-[#F3EDE4]/80" : "border-[#1C1618]/15 text-[#1C1618]/75"}`}>
                  {tier.includes.map((inc) => (
                    <li key={inc} className="flex gap-3"><span className={`mt-2 h-1 w-1 shrink-0 rounded-full ${tier.featured ? "bg-[#C98A72]" : "bg-[#9C5B46]"}`} />{inc}</li>
                  ))}
                </ul>
                <button onClick={() => startMembership(tier.name)} className={`mt-8 flex items-center justify-between border px-4 py-3 font-mono text-[11px] uppercase tracking-[0.2em] transition ${tier.featured ? "border-[#F3EDE4]/40 hover:bg-[#F3EDE4] hover:text-[#1C1618]" : "border-[#1C1618]/30 hover:bg-[#1C1618] hover:text-[#F3EDE4]"}`}>
                  Join {tier.name} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </EditorialReveal>
            ))}
          </div>

          <EditorialReveal className="mt-10 grid border border-[#1C1618]/15 md:grid-cols-12">
            <div className="bg-[#4E6154] p-7 text-[#F3EDE4] md:col-span-4 md:p-9">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F3EDE4]/70">Digital gift vouchers</p>
              <p className="mt-4 font-serif text-[36px] leading-[1]">Give someone the gift of stillness.</p>
              <ul className="mt-6 space-y-2 font-mono text-[12px] text-[#F3EDE4]/85">
                {GIFT_VOUCHERS.map((v) => <li key={v.name} className="flex justify-between border-b border-[#F3EDE4]/15 pb-2"><span>{v.name.replace("Gift Voucher — ", "")}</span><span>{v.valueKsh ? formatKsh(v.valueKsh) : "From KSh 1,000"}</span></li>)}
              </ul>
            </div>
            <div id="membership-enquiry" className="scroll-mt-24 p-7 md:col-span-8 md:p-9">
              {memberDone ? (
                <div className="animate-fade-up">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4E6154] text-[#F3EDE4]"><Check className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-serif text-[32px] leading-none">Thank you — request received.</h3>
                  <p className="mt-2 text-[14px] text-[#1C1618]/70">Reference <span className="font-mono">{memberDone.ref_code}</span> · {memberDone.tier_name}. Our membership concierge will be in touch.</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <a href={memberDone.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-[#4E6154] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[#F3EDE4]"><MessageCircle className="h-3.5 w-3.5" /> Continue on WhatsApp</a>
                    <button onClick={() => setMemberDone(null)} className="border border-[#1C1618]/25 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.2em]">New request</button>
                  </div>
                </div>
              ) : (
                <form onSubmit={submitMembership}>
                  <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#9C5B46]">Membership &amp; gift enquiry</p>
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
                  {memberError && <p role="alert" className="mt-4 text-[13px] text-[#9C5B46]">{memberError}</p>}
                  <button type="submit" disabled={memberBusy} className="mt-6 inline-flex items-center gap-3 bg-[#1C1618] px-6 py-3.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#F3EDE4] transition hover:bg-[#9C5B46] disabled:opacity-60">
                    {memberBusy ? "Sending…" : "Send request"} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* ───────── Visit + Footer ───────── */}
      <footer id="visit" className="candle-glow bg-[#1C1618] text-[#F3EDE4]">
        <div className="mx-auto max-w-[1440px] px-5 pt-20 md:px-10">
          <div className="grid gap-10 border-b border-[#F3EDE4]/15 pb-14 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#C98A72]">07 — Visit</p>
              <h2 className="mt-4 font-serif text-[44px] leading-[0.95] md:text-[60px]">{BRAND.address}</h2>
              <p className="mt-4 text-[14px] text-[#F3EDE4]/65">{BRAND.hours} · Complimentary parking for guests</p>
            </div>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:col-span-7 lg:grid-cols-[1.5fr_1fr_1.2fr]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F3EDE4]/50">Contact</p>
                <a href={`https://wa.me/${BRAND.whatsappDigits}`} target="_blank" rel="noopener noreferrer" className="mt-3 block font-mono text-[13px] hover:text-[#C98A72]">{BRAND.whatsapp}</a>
                <a href={`mailto:${BRAND.email}`} className="mt-1 block whitespace-nowrap text-[13px] text-[#F3EDE4]/80 hover:text-[#C98A72]">{BRAND.email}</a>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F3EDE4]/50]">Explore</p>
                <div className="mt-3 flex flex-col gap-1 text-[13px] text-[#F3EDE4]/80">
                  {NAV.map((n) => <a key={n.href} href={n.href} className="hover:text-[#C98A72]">{n.label}</a>)}
                </div>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F3EDE4]/50">Concierge</p>
                <button onClick={() => setConciergeOpen(true)} className="mt-3 flex items-center gap-2 border border-[#F3EDE4]/25 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.2em] transition hover:border-[#C98A72]">
                  <Sparkles className="h-3.5 w-3.5 text-[#C98A72]" /> AI Wellness Concierge
                </button>
                <Link href="/admin" className="mt-3 block font-mono text-[10px] uppercase tracking-[0.2em] text-[#F3EDE4]/50 hover:text-[#C98A72]">Sanctuary desk →</Link>
              </div>
            </div>
          </div>
          <div className="overflow-hidden py-8 md:py-12">
            <p className="whitespace-nowrap font-serif text-[22vw] italic leading-[0.8] tracking-[-0.04em] text-[#F3EDE4] md:text-[19vw]">Sora<span className="text-[#9C5B46]">.</span></p>
          </div>
          <div className="flex flex-col gap-2 border-t border-[#F3EDE4]/15 py-5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#F3EDE4]/45 sm:flex-row sm:justify-between">
            <span>© 2026 Sora Sanctuary Nairobi</span>
            <span>Flagship template by Origin Technologies</span>
          </div>
        </div>
      </footer>

      <AiConcierge open={conciergeOpen} onClose={() => setConciergeOpen(false)} onAction={onConciergeAction} />
    </div>
  );
}
