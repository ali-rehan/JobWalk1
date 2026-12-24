const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

export function pad2(value) {
  return String(value).padStart(2, "0");
}

export function dateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key) {
  const [year, month, day] = String(key || "").split("-").map(Number);
  if (!year || !month || !day) return new Date();
  return new Date(year, month - 1, day);
}

export function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date, amount) {
  const next = startOfDay(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function startOfWeekMonday(date) {
  const start = startOfDay(date);
  const weekday = start.getDay();
  const offset = weekday === 0 ? 6 : weekday - 1;
  return addDays(start, -offset);
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function weekDays(date) {
  const start = startOfWeekMonday(date);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function monthGridDays(date) {
  const first = startOfMonth(date);
  const gridStart = startOfWeekMonday(first);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

export function visibleRange(date, view) {
  const days = view === "month" ? monthGridDays(date) : weekDays(date);
  return { from: dateKey(days[0]), to: dateKey(days[days.length - 1]), days };
}

export function localDateKeyFromValue(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateKey(date);
}

export function greetingForHour(hour) {
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
}

export function firstName(person) {
  const raw = String(person?.field1 || person?.Activefield1 || person?.name || "").trim();
  if (!raw) return "";
  return raw.split(/\s+/)[0];
}

export function formatHeaderDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatMonthYear(date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatWalkTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function dayHeading(date, todayKey) {
  if (dateKey(date) === todayKey) return "Today";
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(date);
}

export { WEEKDAY_LABELS };
