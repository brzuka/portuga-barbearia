import { dbRequest, json, validDate, validTime } from "../../lib/supabase.mjs";

const SERVICE_NAMES = [
  "Corte degradê + barba + sobrancelha", "Corte degradê", "Corte na tesoura",
  "Corte social (máquina e tesoura)", "Corte social (máquina 1 ou 2 pentes)",
  "Corte infantil (01 a 12 anos)", "Barba", "Sobrancelha", "Cavanhaque e bigode",
  "Pezinho cabelo", "Luzes (com o corte)", "Nevou (com o corte)", "Botox",
  "Limpeza de pele", "Pigmentação", "Hidratação", "Penteado (escova)",
];

export default async (request) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
  const { date, time, name, services } = body || {};
  const customerName = typeof name === "string" ? name.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 60) : "";
  const isSunday = validDate(date) && new Date(`${date}T00:00:00Z`).getUTCDay() === 0;
  const sundayAllowed = /^2026-12-(1[3-9]|2\d|3[01])$/.test(date || "");
  if (!validDate(date) || !validTime(time) || (isSunday && !sundayAllowed)
    || !customerName || !Array.isArray(services) || !services.length
    || services.some((service) => !SERVICE_NAMES.includes(service))) {
    return json({ error: "Informe seu nome e selecione serviços, data e horário válidos." }, 400);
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
  const blocked = await dbRequest("portuga_service_blocks?select=service_name");
  if (!blocked.ok) return json({ error: "Não foi possível conferir os serviços disponíveis." }, 503);
  if (services.some((service) => (blocked.data || []).some((row) => row.service_name === service))) {
    return json({ error: "Um dos serviços selecionados está indisponível. Atualize a página e escolha outros serviços." }, 409);
  }
  const query = new URLSearchParams({ on_conflict: "appointment_date,appointment_time" });
  const result = await dbRequest(`portuga_slots?${query}`, {
    method: "POST",
    headers: { prefer: "return=minimal" },
    body: JSON.stringify([{
      appointment_date: date,
      appointment_time: time,
      slot_type: "booking",
      customer_name: customerName,
      services: [...new Set(services)],
    }]),
  });
  if (result.status === 409) return json({ error: "Esse horário já foi ocupado. Escolha outro." }, 409);
  if (!result.ok) return json({ error: "Não foi possível reservar. Tente novamente." }, 503);
  return json({ ok: true }, 201);
};

export const config = { path: "/.netlify/functions/bookings" };
