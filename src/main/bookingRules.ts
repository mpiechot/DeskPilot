import type { ServiceSchedule } from "../shared/services.js";

export type BookingSlot = { machine: "Tischfräse" | "Hobel" | "Kreissäge"; start: string; end: string };

export function parseBooking(recipient: string, to: string, subject: string): BookingSlot | null {
  const addresses = to.match(/[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
  if (!recipient || !addresses.some((address) => address.toLowerCase() === recipient.toLowerCase())) return null;
  const match = /^Buchung einer Einweisung\s+(.+?)\s+(\d{2})\.(\d{2})\.(\d{4})\s*\|\s*(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})(?:\s*\|.*)?$/i.exec(subject.trim());
  if (!match) return null;
  const machine = (["Tischfräse", "Hobel", "Kreissäge"] as const).find((name) =>
    new RegExp("(?:^|\\s)" + name + "(?:\\s|$)", "i").test(match[1]));
  if (!machine) return null;
  const [, , day, month, year, start, end] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 ||
      date.getUTCDate() !== Number(day) || date.getUTCDay() !== 6) return null;
  if (!validTime(start) || !validTime(end) || start >= end) return null;
  const dateStr = year + "-" + month + "-" + day;
  // Saturday does not contain Berlin's Sunday DST transitions. Noon yields the correct offset.
  const part = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Berlin", timeZoneName: "longOffset" })
    .formatToParts(new Date(dateStr + "T12:00:00Z")).find((item) => item.type === "timeZoneName")?.value;
  const offset = part?.replace("GMT", "") ?? "";
  if (!/^[+-]\d{2}:\d{2}$/.test(offset)) return null;
  return { machine, start: dateStr + "T" + start + ":00" + offset, end: dateStr + "T" + end + ":00" + offset };
}

export function validTime(value: string): boolean {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}
export function scheduleAllows(schedule: ServiceSchedule, now: Date): boolean {
  if (schedule.mode === "startup") return true;
  const time = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  if (schedule.from <= schedule.to) return schedule.weekdays.includes(now.getDay()) && time >= schedule.from && time <= schedule.to;
  return (time >= schedule.from && schedule.weekdays.includes(now.getDay())) ||
    (time <= schedule.to && schedule.weekdays.includes((now.getDay() + 6) % 7));
}
export function groupBookings(bookings: Record<string, BookingSlot>): Array<{ slot: BookingSlot; count: number }> {
  const groups = new Map<string, { slot: BookingSlot; count: number }>();
  for (const slot of Object.values(bookings)) {
    const key = [slot.machine, slot.start, slot.end].join("|");
    const previous = groups.get(key);
    groups.set(key, { slot, count: (previous?.count ?? 0) + 1 });
  }
  return [...groups.values()];
}
