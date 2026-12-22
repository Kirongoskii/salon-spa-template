import { NextResponse } from "next/server";
import { getSupabaseServerClient, type AppointmentStatus } from "@/lib/supabase";

const VALID: AppointmentStatus[] = ["Pending", "Confirmed", "In Session", "Completed", "Cancelled"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const status = String(body.status ?? "") as AppointmentStatus;
    if (!VALID.includes(status)) return NextResponse.json({ error: "Invalid appointment status." }, { status: 400 });
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.from("spa_appointments").update({ status }).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ appointment: data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("spa_appointments").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to delete" }, { status: 500 });
  }
}
