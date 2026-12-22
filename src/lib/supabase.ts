import { createClient } from "@supabase/supabase-js";

export type AppointmentStatus = "Pending" | "Confirmed" | "In Session" | "Completed" | "Cancelled";
export type MembershipStatus = "New" | "Contacted" | "Active" | "Closed";

export interface AppointmentRecord {
  id: string;
  ref_code: string;
  client_name: string;
  phone: string;
  email: string | null;
  category: string | null;
  treatment_name: string;
  add_ons: string | null;
  therapist: string | null;
  appointment_date: string;
  time_slot: string;
  duration_min: number;
  total_ksh: number;
  payment_option: string;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string;
}

export interface MembershipRecord {
  id: string;
  ref_code: string;
  client_name: string;
  phone: string;
  email: string | null;
  tier_name: string;
  monthly_ksh: number;
  is_gift: boolean;
  recipient_name: string | null;
  message: string | null;
  status: MembershipStatus;
  created_at: string;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://kqktluyctqjbykssnegz.supabase.co";
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtxa3RsdXljdHFqYnlrc3NuZWd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3ODgyOTMsImV4cCI6MjExMzM2NDI5M30.cZOHkiRajcne_wFOiU2Cply3BFVMvtu31xm3vEg7Lak";

export function getSupabaseServerClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
