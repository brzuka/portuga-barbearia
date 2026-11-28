import { dbRequest, json, validDate } from "../../lib/supabase.mjs";

export default async (request) => {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
  const date = new URL(request.url).searchParams.get("date");
  if (!validDate(date)) return json({ error: "Invalid date" }, 400);
  try {
    const query = new URLSearchParams({
      appointment_date: `eq.${date}`,
      select: "appointment_time,slot_type",
    });
    const result = await dbRequest(`portuga_slots?${query}`);
    if (!result.ok) return json({ error: "Agenda temporarily unavailable" }, 503);
    // Service blocks are an optional migration for existing deployments. If the
    // table has not been created yet, keep the date availability working.
    let blockedServices = [];
    try {
      const services = await dbRequest("portuga_service_blocks?select=service_name");
      if (services.ok) blockedServices = (services.data || []).map((row) => row.service_name);
    } catch {}
    return json({ blockedServices, slots: (result.data || []).map((row) => ({
      time: row.appointment_time,
      kind: row.slot_type,
    })) });
  } catch {
    return json({ error: "Agenda temporarily unavailable" }, 503);
  }
};

export const config = { path: "/.netlify/functions/availability" };
