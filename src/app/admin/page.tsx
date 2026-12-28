"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, RefreshCw, Search, CalendarDays, CheckCircle2, Users, Wallet } from "lucide-react";
import { formatKsh } from "@/data/spa";
import type { AppointmentRecord, AppointmentStatus, MembershipRecord, MembershipStatus } from "@/lib/supabase";

const STATUSES: AppointmentStatus[] = ["Pending", "Confirmed", "In Session", "Completed", "Cancelled"];
const M_STATUSES: MembershipStatus[] = ["New", "Contacted", "Active", "Closed"];

const STATUS_STYLE: Record<string, string> = {
  Pending: "border-[#E8A9B0]/60 text-[#8A4A58] bg-[#E8A9B0]/10",
  Confirmed: "border-[#6E4A5E]/60 text-[#6E4A5E] bg-[#6E4A5E]/10",
  "In Session": "border-[#A4505F]/60 text-[#A4505F] bg-[#A4505F]/10",
  Completed: "border-[#3A2430]/30 text-[#3A2430]/70 bg-[#3A2430]/5",
  Cancelled: "border-[#8a2f2f]/40 text-[#8a2f2f] bg-[#8a2f2f]/5",
  New: "border-[#E8A9B0]/60 text-[#8A4A58] bg-[#E8A9B0]/10",
  Contacted: "border-[#A4505F]/60 text-[#A4505F] bg-[#A4505F]/10",
  Active: "border-[#6E4A5E]/60 text-[#6E4A5E] bg-[#6E4A5E]/10",
  Closed: "border-[#3A2430]/30 text-[#3A2430]/70 bg-[#3A2430]/5",
};

function nairobiToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function csvEscape(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export default function AdminPage() {
  const [tab, setTab] = useState<"appointments" | "memberships">("appointments");
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [memberships, setMemberships] = useState<MembershipRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [updated, setUpdated] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, m] = await Promise.all([fetch("/api/appointments", { cache: "no-store" }), fetch("/api/memberships", { cache: "no-store" })]);
      const aj = await a.json();
      const mj = await m.json();
      if (!a.ok) throw new Error(aj.error || "Failed to load appointments");
      if (!m.ok) throw new Error(mj.error || "Failed to load memberships");
      setAppointments(aj.appointments ?? []);
      setMemberships(mj.memberships ?? []);
      setUpdated(new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const today = nairobiToday();
  const kpis = useMemo(() => {
    const active = appointments.filter((a) => a.status !== "Cancelled");
    return {
      total: appointments.length,
      confirmedToday: appointments.filter((a) => a.appointment_date === today && (a.status === "Confirmed" || a.status === "In Session" || a.status === "Completed")).length,
      membershipLeads: memberships.length,
      revenue: active.reduce((s, a) => s + (a.total_ksh || 0), 0),
    };
  }, [appointments, memberships, today]);

  const filteredAppointments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return appointments.filter((a) => {
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (!q) return true;
      return [a.ref_code, a.client_name, a.phone, a.treatment_name, a.therapist ?? "", a.appointment_date].some((v) => v.toLowerCase().includes(q));
    });
  }, [appointments, query, statusFilter]);

  const filteredMemberships = useMemo(() => {
    const q = query.trim().toLowerCase();
    return memberships.filter((m) => !q || [m.ref_code, m.client_name, m.phone, m.tier_name].some((v) => v.toLowerCase().includes(q)));
  }, [memberships, query]);

  const updateAppointment = async (id: string, status: AppointmentStatus) => {
    const prev = appointments;
    setAppointments((list) => list.map((a) => (a.id === id ? { ...a, status } : a)));
    const res = await fetch(`/api/appointments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (!res.ok) { setAppointments(prev); setError("Could not update status."); }
  };

  const updateMembership = async (id: string, status: MembershipStatus) => {
    const prev = memberships;
    setMemberships((list) => list.map((m) => (m.id === id ? { ...m, status } : m)));
    const res = await fetch(`/api/memberships/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (!res.ok) { setMemberships(prev); setError("Could not update status."); }
  };

  const exportCsv = () => {
    let rows: unknown[][];
    if (tab === "appointments") {
      rows = [["Ref", "Client", "Phone", "Email", "Category", "Treatment", "Add-ons", "Therapist", "Date", "Time", "Duration (min)", "Total (KSh)", "Payment", "Status", "Notes", "Created"],
        ...filteredAppointments.map((a) => [a.ref_code, a.client_name, a.phone, a.email, a.category, a.treatment_name, a.add_ons, a.therapist, a.appointment_date, a.time_slot, a.duration_min, a.total_ksh, a.payment_option, a.status, a.notes, a.created_at])];
    } else {
      rows = [["Ref", "Client", "Phone", "Email", "Tier", "Amount (KSh)", "Gift", "Recipient", "Status", "Created"],
        ...filteredMemberships.map((m) => [m.ref_code, m.client_name, m.phone, m.email, m.tier_name, m.monthly_ksh, m.is_gift ? "Yes" : "No", m.recipient_name, m.status, m.created_at])];
    }
    const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `sora-${tab}-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpiCards = [
    { label: "Total Appointments", value: String(kpis.total), icon: CalendarDays },
    { label: "Confirmed Today", value: String(kpis.confirmedToday), icon: CheckCircle2 },
    { label: "Membership Leads", value: String(kpis.membershipLeads), icon: Users },
    { label: "Projected Revenue", value: formatKsh(kpis.revenue), icon: Wallet },
  ];

  return (
    <div className="min-h-screen bg-[#FAF1EE] text-[#3A2430]">
      <header className="border-b border-[#3A2430]/15 bg-[#3A2430] text-[#FAF1EE]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex h-9 w-9 items-center justify-center border border-[#FAF1EE]/25 transition hover:border-[#E8A9B0]" aria-label="Back to site"><ArrowLeft className="h-4 w-4" /></Link>
            <div>
              <p className="font-mono text-[13px] text-[#E8A9B0] font-medium">Sora Sanctuary · Gigiri</p>
              <h1 className="font-serif text-[26px] leading-none md:text-[32px]">Sanctuary Schedule &amp; Bookings Desk</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {updated && <span className="hidden font-mono text-[13px] text-[#FAF1EE]/50 sm:inline font-medium">Updated {updated} EAT</span>}
            <button onClick={load} className="flex items-center gap-2 border border-[#FAF1EE]/25 px-3 py-2 font-mono text-[13px] transition hover:border-[#E8A9B0] font-medium"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh</button>
            <button onClick={exportCsv} className="flex items-center gap-2 bg-[#A4505F] px-3 py-2 font-mono text-[13px] transition hover:bg-[#B5626F] font-medium"><Download className="h-3.5 w-3.5" /> CSV</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
        <div className="grid grid-cols-2 gap-px border border-[#3A2430]/15 bg-[#3A2430]/15 lg:grid-cols-4">
          {kpiCards.map((k) => (
            <div key={k.label} className="bg-[#FAF1EE] p-4 md:p-6">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[13px] text-[#3A2430]/55 md:text-[13px] font-medium">{k.label}</p>
                <k.icon className="h-4 w-4 text-[#A4505F]" />
              </div>
              <p className="mt-3 whitespace-nowrap font-serif text-[28px] leading-none tabular-nums md:text-[40px]">{k.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex border border-[#3A2430]/20">
            {(["appointments", "memberships"] as const).map((t) => (
              <button key={t} onClick={() => { setTab(t); setStatusFilter("All"); }} className={`px-4 py-2 font-mono text-[13px] transition font-medium ${tab === t ? "bg-[#3A2430] text-[#FAF1EE]" : "hover:bg-[#F1E1DC]"}`}>
                {t === "appointments" ? `Appointments (${appointments.length})` : `Memberships (${memberships.length})`}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex items-center gap-2 border border-[#3A2430]/20 bg-[#FFF9F7] px-3">
              <Search className="h-3.5 w-3.5 text-[#3A2430]/50" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search code, client, treatment…" className="w-full bg-transparent py-2 text-[13px] focus:outline-none sm:w-64" />
            </label>
            {tab === "appointments" && (
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-[#3A2430]/20 bg-[#FFF9F7] px-3 py-2 font-mono text-[13px] focus:outline-none font-medium">
                {["All", ...STATUSES].map((s) => <option key={s}>{s}</option>)}
              </select>
            )}
          </div>
        </div>

        {error && <p className="mt-4 border border-[#A4505F]/40 bg-[#A4505F]/10 px-3 py-2 text-[13px] text-[#A4505F]">{error}</p>}

        {tab === "appointments" ? (
          <>
            {/* Desktop table */}
            <div className="mt-4 hidden overflow-x-auto border border-[#3A2430]/15 md:block">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#F1E1DC] font-mono text-[13px] text-[#3A2430]/60 font-medium">
                  <tr>
                    {["Code", "Client", "Treatment", "Therapist", "Date · Time", "Total", "Payment", "Status"].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3A2430]/10">
                  {filteredAppointments.map((a) => (
                    <tr key={a.id} className="bg-[#FFF9F7] align-top">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px]">{a.ref_code}</td>
                      <td className="px-4 py-3"><p className="whitespace-nowrap font-medium">{a.client_name}</p><p className="whitespace-nowrap font-mono text-[11px] text-[#3A2430]/55">{a.phone}</p></td>
                      <td className="px-4 py-3"><p>{a.treatment_name}</p>{a.add_ons && <p className="text-[11px] text-[#3A2430]/55">+ {a.add_ons}</p>}<p className="font-mono text-[10px] text-[#3A2430]/45">{a.duration_min} min</p></td>
                      <td className="whitespace-nowrap px-4 py-3">{a.therapist}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px]">{a.appointment_date}<br /><span className="text-[#3A2430]/55">{a.time_slot}</span></td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px] tabular-nums">{formatKsh(a.total_ksh)}</td>
                      <td className="px-4 py-3 text-[12px]">{a.payment_option}</td>
                      <td className="px-4 py-3">
                        <select value={a.status} onChange={(e) => updateAppointment(a.id, e.target.value as AppointmentStatus)} className={`border px-2 py-1 font-mono text-[13px] focus:outline-none font-medium ${STATUS_STYLE[a.status]}`}>
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                  {!loading && filteredAppointments.length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-[#3A2430]/55">No appointments match.</td></tr>}
                </tbody>
              </table>
            </div>
            {/* Mobile cards */}
            <div className="mt-4 space-y-3 md:hidden">
              {filteredAppointments.map((a) => (
                <div key={a.id} className="border border-[#3A2430]/15 bg-[#FFF9F7] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] text-[#A4505F]">{a.ref_code}</p>
                      <p className="font-serif text-[22px] leading-tight">{a.client_name}</p>
                      <p className="whitespace-nowrap font-mono text-[11px] text-[#3A2430]/55">{a.phone}</p>
                    </div>
                    <select value={a.status} onChange={(e) => updateAppointment(a.id, e.target.value as AppointmentStatus)} className={`shrink-0 border px-2 py-1 font-mono text-[13px] font-medium ${STATUS_STYLE[a.status]}`}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <p className="mt-3 text-[13px]">{a.treatment_name}{a.add_ons ? <span className="text-[#3A2430]/55"> + {a.add_ons}</span> : null}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#3A2430]/10 pt-3 font-mono text-[11px]">
                    <div><p className="text-[13px] text-[#3A2430]/45 font-medium">When</p>{a.appointment_date}<br />{a.time_slot}</div>
                    <div><p className="text-[13px] text-[#3A2430]/45 font-medium">Therapist</p>{a.therapist}</div>
                    <div><p className="text-[13px] text-[#3A2430]/45 font-medium">Total</p>{formatKsh(a.total_ksh)}</div>
                  </div>
                </div>
              ))}
              {!loading && filteredAppointments.length === 0 && <p className="py-8 text-center text-[13px] text-[#3A2430]/55">No appointments match.</p>}
            </div>
          </>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filteredMemberships.map((m) => (
              <div key={m.id} className="border border-[#3A2430]/15 bg-[#FFF9F7] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] text-[#A4505F]">{m.ref_code}{m.is_gift ? " · Gift" : ""}</p>
                    <p className="font-serif text-[22px] leading-tight">{m.client_name}</p>
                    <p className="font-mono text-[11px] text-[#3A2430]/55">{m.phone}</p>
                  </div>
                  <select value={m.status} onChange={(e) => updateMembership(m.id, e.target.value as MembershipStatus)} className={`shrink-0 border px-2 py-1 font-mono text-[13px] font-medium ${STATUS_STYLE[m.status]}`}>
                    {M_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <p className="mt-3 text-[13px]">{m.tier_name}</p>
                <p className="font-mono text-[12px]">{formatKsh(m.monthly_ksh)}{m.is_gift ? "" : " / month"}</p>
                {m.recipient_name && <p className="mt-1 text-[12px] text-[#3A2430]/60">For: {m.recipient_name}</p>}
                {m.message && <p className="mt-1 text-[12px] italic text-[#3A2430]/60">“{m.message}”</p>}
              </div>
            ))}
            {!loading && filteredMemberships.length === 0 && <p className="py-8 text-center text-[13px] text-[#3A2430]/55">No membership requests.</p>}
          </div>
        )}
      </main>
    </div>
  );
}
