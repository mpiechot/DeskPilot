import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
import path from "node:path";
import { defaultBookingServiceConfig, type BookingServiceConfig, type ServiceState } from "../shared/services.js";
import { parseBooking, groupBookings, scheduleAllows, validTime, type BookingSlot } from "./bookingRules.js";

type Ledger = Record<string, Record<string, BookingSlot>>;
type Store = { config: BookingServiceConfig; ledger: Ledger };
type MessageList = { messages?: { id: string }[]; nextPageToken?: string };
type Message = { payload?: { headers?: { name: string; value: string }[] } };
type CalendarEvent = { id: string; summary?: string; description?: string; start?: { dateTime?: string }; end?: { dateTime?: string }; status?: string; etag?: string };
type EventList = { items?: CalendarEvent[]; nextPageToken?: string };

function validate(value: BookingServiceConfig): BookingServiceConfig {
  if (!value || typeof value.enabled !== "boolean" || typeof value.recipient !== "string" ||
      typeof value.calendarId !== "string" || !value.schedule) throw new Error("Invalid service settings.");
  const recipient = value.recipient.trim().toLowerCase();
  const calendarId = value.calendarId.trim();
  if ((recipient && !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(recipient)) ||
      (value.enabled && !recipient) || !calendarId || calendarId.length > 300) throw new Error("Set a valid exact recipient and calendar ID before enabling.");
  const rule = value.schedule;
  if (!["interval", "startup"].includes(rule.mode) || !Number.isInteger(rule.intervalMinutes) ||
      rule.intervalMinutes < 1 || rule.intervalMinutes > 1440 ||
      !Array.isArray(rule.weekdays) || !rule.weekdays.every((day) => Number.isInteger(day) && day >= 0 && day <= 6) ||
      (rule.mode === "interval" && !rule.weekdays.length) || !validTime(rule.from) || !validTime(rule.to)) throw new Error("Invalid schedule.");
  return { enabled: value.enabled, recipient, calendarId, schedule: { ...rule, weekdays: [...new Set(rule.weekdays)] } };
}

async function google<T>(url: string, token: string, signal: AbortSignal, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", ...init.headers } });
  if (!response.ok) throw new Error("Google API request failed (" + response.status + ").");
  return await response.json() as T;
}

function credentialsReady(): boolean {
  return Boolean(process.env.DESKPILOT_GOOGLE_CLIENT_ID && process.env.DESKPILOT_GOOGLE_CLIENT_SECRET && process.env.DESKPILOT_GOOGLE_REFRESH_TOKEN);
}
async function accessToken(signal: AbortSignal): Promise<string> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.DESKPILOT_GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.DESKPILOT_GOOGLE_CLIENT_SECRET ?? "",
      refresh_token: process.env.DESKPILOT_GOOGLE_REFRESH_TOKEN ?? "",
      grant_type: "refresh_token"
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)])
  });
  if (!response.ok) throw new Error("Google OAuth refresh failed (" + response.status + ").");
  const result = await response.json() as { access_token?: string };
  if (!result.access_token) throw new Error("Google did not return an access token.");
  return result.access_token;
}

export class BookingService {
  private readonly file: string;
  private store: Store = { config: structuredClone(defaultBookingServiceConfig), ledger: {} };
  private timer: ReturnType<typeof setInterval> | null = null;
  private controller: AbortController | null = null;
  private lastAttempt = 0;
  private startupAttempted = false;
  private state: ServiceState;
  private storageError = false;

  constructor(directory: string) {
    this.file = path.join(directory, "desktop-services.json");
    this.state = { id: "hobbyhimmel-calendar", name: "Hobbyhimmel Calendar Sync", config: this.store.config, status: "disabled", lastRun: null, message: "" };
    try {
      if (existsSync(this.file)) {
        const saved = JSON.parse(readFileSync(this.file, "utf8")) as Store;
        this.store = { config: validate(saved.config), ledger: saved.ledger ?? {} };
      }
      this.refreshState();
    } catch {
      this.storageError = true;
      this.state = { ...this.state, status: "error", message: "Local service data could not be loaded. Original file preserved." };
    }
  }

  private persist(): void {
    mkdirSync(path.dirname(this.file), { recursive: true });
    const temp = this.file + ".tmp";
    writeFileSync(temp, JSON.stringify(this.store, null, 2), { mode: 0o600 });
    renameSync(temp, this.file);
  }

  private refreshState(): void {
    const config = this.store.config;
    const ready = Boolean(config.recipient && credentialsReady());
    this.state = { ...this.state, config, status: !config.enabled ? "disabled" : !ready ? "unconfigured" : "idle",
      message: !config.enabled ? "Disabled." : !ready ? "Set recipient and local Google OAuth credentials." : "Ready." };
  }
  list(): ServiceState[] { return [this.state]; }
  update(config: BookingServiceConfig): ServiceState {
    if (this.storageError) throw new Error("Repair local service data before changing settings.");
    const next = validate(config);
    const previous = this.store.config;
    this.store.config = next;
    try { this.persist(); } catch { this.store.config = previous; throw new Error("Could not save service settings."); }
    this.controller?.abort();
    this.lastAttempt = 0;
    this.startupAttempted = false;
    this.refreshState();
    void this.tick();
    return this.state;
  }
  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => { void this.tick(); }, 15000);
    void this.tick();
  }
  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.controller?.abort();
  }
  private async tick(): Promise<void> {
    const { config } = this.store;
    if (this.storageError || !config.enabled || !config.recipient || !credentialsReady() || this.controller) return;
    if (!scheduleAllows(config.schedule, new Date())) return;
    if (config.schedule.mode === "startup" ? this.startupAttempted : Date.now() - this.lastAttempt < config.schedule.intervalMinutes * 60000) return;
    await this.run();
  }
  async run(): Promise<ServiceState> {
    if (this.storageError || !this.store.config.enabled || this.controller) return this.state;
    if (!this.store.config.recipient || !credentialsReady()) { this.refreshState(); return this.state; }
    const controller = new AbortController();
    this.controller = controller;
    this.lastAttempt = Date.now();
    this.startupAttempted = true;
    const config = structuredClone(this.store.config);
    this.state = { ...this.state, status: "running", message: "Checking matching booking emails." };
    try {
      const count = await this.sync(config, controller.signal);
      if (!controller.signal.aborted) this.state = { ...this.state, status: "idle", lastRun: new Date().toISOString(), message: count + " matching appointment(s) synchronized." };
    } catch (error) {
      if (!controller.signal.aborted) this.state = { ...this.state, status: "error", lastRun: new Date().toISOString(), message: error instanceof Error ? error.message : "Synchronization failed." };
    } finally {
      this.controller = null;
    }
    return this.state;
  }

  private async sync(config: BookingServiceConfig, signal: AbortSignal): Promise<number> {
    const token = await accessToken(signal);
    const gmail = "https://gmail.googleapis.com/gmail/v1/users/me";
    const profile = await google<{ emailAddress: string }>(gmail + "/profile", token, signal);
    const scope = createHash("sha256").update(JSON.stringify([profile.emailAddress, config.recipient, config.calendarId])).digest("hex");
    const bookings = { ...(this.store.ledger[scope] ?? {}) };
    let page: string | undefined;
    do {
      // Server-side recipient and subject filtering; retrieve headers only, never email bodies.
      const query = new URLSearchParams({ q: 'to:"' + config.recipient + '" subject:"Buchung einer Einweisung"', maxResults: "500" });
      if (page) query.set("pageToken", page);
      const list = await google<MessageList>(gmail + "/messages?" + query, token, signal);
      for (const message of list.messages ?? []) {
        signal.throwIfAborted();
        if (Object.hasOwn(bookings, message.id)) continue;
        const headers = new URLSearchParams({ format: "metadata" });
        headers.append("metadataHeaders", "To");
        headers.append("metadataHeaders", "Subject");
        const detail = await google<Message>(gmail + "/messages/" + encodeURIComponent(message.id) + "?" + headers, token, signal);
        const values = detail.payload?.headers ?? [];
        const to = values.filter((header) => header.name.toLowerCase() === "to").map((header) => header.value).join(", ");
        const subject = values.find((header) => header.name.toLowerCase() === "subject")?.value ?? "";
        const slot = parseBooking(config.recipient, to, subject);
        if (slot) bookings[message.id] = slot;
      }
      page = list.nextPageToken;
    } while (page);
    signal.throwIfAborted();
    // Persist before touching the calendar; retries recompute absolute counts rather than incrementing.
    const previous = this.store.ledger[scope];
    this.store.ledger[scope] = bookings;
    try { this.persist(); } catch (error) {
      if (previous) this.store.ledger[scope] = previous; else delete this.store.ledger[scope];
      throw error;
    }
    const groups = groupBookings(bookings);
    const calendar = "https://www.googleapis.com/calendar/v3/calendars/" + encodeURIComponent(config.calendarId) + "/events";
    for (const { slot, count } of groups) {
      signal.throwIfAborted();
      const summary = "Einweisung " + slot.machine;
      const matches: CalendarEvent[] = [];
      let cursor: string | undefined;
      do {
        const params = new URLSearchParams({ timeMin: slot.start, timeMax: slot.end, singleEvents: "true", showDeleted: "false" });
        if (cursor) params.set("pageToken", cursor);
        const result = await google<EventList>(calendar + "?" + params, token, signal);
        matches.push(...(result.items ?? []).filter((event) => event.status !== "cancelled" && event.summary === summary &&
          Date.parse(event.start?.dateTime ?? "") === Date.parse(slot.start) && Date.parse(event.end?.dateTime ?? "") === Date.parse(slot.end)));
        cursor = result.nextPageToken;
      } while (cursor);
      if (matches.length > 1) throw new Error("Multiple identical calendar appointments found; resolve duplicates before syncing.");
      const existing = matches[0];
      const countLine = "Anzahl Personen: " + count;
      const original = existing?.description ?? "";
      const description = /(?:^|\n)Anzahl Personen:\s*\d+/i.test(original)
        ? original.replace(/(^|\n)Anzahl Personen:\s*\d+/i, "$1" + countLine)
        : [original.trimEnd(), countLine].filter(Boolean).join("\n");
      if (existing) {
        if (description !== original) await google(calendar + "/" + encodeURIComponent(existing.id), token, signal, {
          method: "PATCH", body: JSON.stringify({ description }), headers: existing.etag ? { "If-Match": existing.etag } : {}
        });
      } else {
        const id = createHash("sha256").update(JSON.stringify([slot.machine, slot.start, slot.end])).digest("hex");
        await google(calendar, token, signal, { method: "POST", body: JSON.stringify({
          id, summary, description, start: { dateTime: slot.start, timeZone: "Europe/Berlin" },
          end: { dateTime: slot.end, timeZone: "Europe/Berlin" }
        }) });
      }
    }
    return groups.length;
  }
}
