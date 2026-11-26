import { dbRequest, json, validDate, validTime } from "../../lib/supabase.mjs";

export default async (request) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const { date, time } = body || {};
  if (!validDate(date) || !validTime(time) || new Date(`${date}T00:00:00Z`).getUTCDay() === 0) {
    return json({ error: "Confira a data e o horário." }, 400);
  }
  const now = new Date();
  const localDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
  const localTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(now);
  if (date < localDate || (date === localDate && time <= localTime)) {
    return json({ error: "Escolha um horário futuro." }, 400);
  }
  const query = new URLSearchParams({ on_conflict: "appointment_date,appointment_time" });
  const result = await dbRequest(`portuga_slots?${query}`, {
    method: "POST",
    headers: { prefer: "return=minimal" },
    body: JSON.stringify([{
      appointment_date: date,
      appointment_time: time,
      slot_type: "booking",
    }]),
  });
  if (result.status === 409) return json({ error: "Esse horário já foi ocupado. Escolha outro." }, 409);
  if (!result.ok) return json({ error: "Não foi possível reservar. Tente novamente." }, 503);
  return json({ ok: true }, 201);
};

export const config = { path: "/.netlify/functions/bookings" };
