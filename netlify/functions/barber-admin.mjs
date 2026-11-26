import { timingSafeEqual } from "node:crypto";
import { dbRequest, HOURS, json, validDate, validTime } from "../../lib/supabase.mjs";

function sameSecret(a, b) {
  const left = Buffer.from(a || "");
  const right = Buffer.from(b || "");
  return left.length === right.length && timingSafeEqual(left, right);
}

export default async (request) => {
  const configuredSecret = process.env.BARBER_ADMIN_SECRET;
  const suppliedSecret = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!configuredSecret || !sameSecret(suppliedSecret, configuredSecret)) {
    return json({ error: "Chave do barbeiro inválida." }, 401);
  }
  if (request.method === "GET") {
    const date = new URL(request.url).searchParams.get("date");
    if (!validDate(date)) return json({ error: "Escolha uma data válida." }, 400);
    const query = new URLSearchParams({ appointment_date: `eq.${date}`, slot_type: "eq.booking", select: "appointment_date,appointment_time,slot_type", order: "appointment_time.asc" });
    const result = await dbRequest(`portuga_slots?${query}`);
    if (!result.ok) return json({ error: "Não foi possível carregar os agendamentos." }, 503);
    return json({ bookings: result.data || [] });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const { action, date, time, scope } = body || {};
  if (!validDate(date) || !["block", "unblock", "cancel"].includes(action)
    || (action !== "cancel" && (!["time", "day"].includes(scope) || (scope === "time" && !validTime(time))))
    || (action === "cancel" && !validTime(time))) {
    return json({ error: "Confira data, ação e horário." }, 400);
  }

  if (action === "cancel") {
    const filters = new URLSearchParams({ appointment_date: `eq.${date}`, appointment_time: `eq.${time}`, slot_type: "eq.booking" });
    const result = await dbRequest(`portuga_slots?${filters}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
    if (!result.ok) return json({ error: "Não foi possível cancelar o agendamento." }, 503);
    return json({ message: "Agendamento cancelado; horário liberado novamente." });
  }

  if (action === "block") {
    const hours = scope === "day" ? HOURS : [time];
    const rows = hours.map((hour) => ({
      appointment_date: date,
      appointment_time: hour,
      slot_type: "blocked",
    }));
    const query = new URLSearchParams({ on_conflict: "appointment_date,appointment_time" });
    const result = await dbRequest(`portuga_slots?${query}`, {
      method: "POST",
      headers: { prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify(rows),
    });
    if (!result.ok) return json({ error: "Não foi possível bloquear. Tente novamente." }, 503);
    return json({ message: scope === "day"
      ? "Horários livres do dia bloqueados. Reservas existentes foram preservadas."
      : "Horário bloqueado." });
  }

  const filters = new URLSearchParams({
    appointment_date: `eq.${date}`,
    slot_type: "eq.blocked",
  });
  if (scope === "time") filters.set("appointment_time", `eq.${time}`);
  const result = await dbRequest(`portuga_slots?${filters}`, {
    method: "DELETE",
    headers: { prefer: "return=minimal" },
  });
  if (!result.ok) return json({ error: "Não foi possível liberar o horário." }, 503);
  return json({ message: scope === "day" ? "Bloqueios removidos para esse dia." : "Bloqueio removido." });
};

export const config = { path: "/.netlify/functions/barber-admin" };
