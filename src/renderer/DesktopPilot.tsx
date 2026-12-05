import { Keyboard, Settings, Workflow } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { defaultBookingServiceConfig, type BookingServiceConfig, type ServiceState } from "../shared/services";

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function DesktopPilot() {
  const [services, setServices] = useState<ServiceState[]>([]);
  const [draft, setDraft] = useState<BookingServiceConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!window.deskPilot?.listServices) return;
    let active = true;
    const refresh = () => {
      void window.deskPilot.listServices().then((items) => {
        if (active) setServices(items);
      }).catch(() => { if (active) setError("Could not load services."); });
    };
    refresh();
    const timer = window.setInterval(refresh, 2000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (draft && !dialog.current?.open) dialog.current?.showModal();
  }, [draft]);

  function updateState(state: ServiceState) {
    setServices((previous) => previous.some((item) => item.id === state.id)
      ? previous.map((item) => item.id === state.id ? state : item) : [...previous, state]);
  }

  async function save(config: BookingServiceConfig, close = false) {
    setBusy(true);
    setError("");
    try {
      updateState(await window.deskPilot.updateBookingService(config));
      if (close) { dialog.current?.close(); setDraft(null); }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save service.");
    } finally { setBusy(false); }
  }

  const service = services[0];
  return (
    <main className="desktopDashboard" data-pilot="desktop" aria-label="DesktopPilot">
      <section className="desktopRegion desktopShortcuts" aria-label="Keyboard shortcuts">
        <header className="desktopRegionHeader"><Keyboard aria-hidden="true" /><h2>Keyboard shortcuts</h2></header>
        <div className="desktopShortcutPlaceholder">Reserved for configurable shortcuts and keypads.</div>
      </section>
      <section className="desktopRegion desktopServices" aria-label="Services">
        <header className="desktopRegionHeader"><Workflow aria-hidden="true" /><h2>Services</h2></header>
        <div className="desktopServiceScroll">
          <table className="desktopServiceTable">
            <thead><tr><th scope="col">Service</th><th scope="col">On/Off</th><th scope="col">Settings</th></tr></thead>
            <tbody>
              {(services.length ? services : [{
                id: "hobbyhimmel-calendar" as const, name: "Hobbyhimmel Calendar Sync",
                config: defaultBookingServiceConfig, status: "unconfigured" as const, message: "", lastRun: null
              }]).map((item) => (
                <tr key={item.id}>
                  <td><span className="desktopServiceName">{item.name}</span><small className="desktopServiceStatus" title={item.message}>{item.status}</small></td>
                  <td><button type="button" className="desktopServiceToggle" role="switch" aria-checked={item.config.enabled}
                    aria-label={item.name + " on/off"} disabled={busy || !service}
                    onClick={() => void save({ ...item.config, enabled: !item.config.enabled })}>{item.config.enabled ? "On" : "Off"}</button></td>
                  <td><button type="button" className="desktopServiceSettings" aria-label={item.name + " settings"} disabled={!service || busy}
                    onClick={() => { setError(""); setDraft(structuredClone(item.config)); }}><Settings aria-hidden="true" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {error && !draft ? <small role="alert">{error}</small> : null}
        </div>
      </section>
      <section className="desktopRegion desktopReserved" aria-label="Reserved area" />
      {draft ? (
        <dialog ref={dialog} className="desktopServiceDialog" onClose={() => setDraft(null)}>
          <h2>Hobbyhimmel Calendar Sync</h2>
          <form onSubmit={(event) => { event.preventDefault(); void save(draft, true); }}>
            <label>Exact recipient email
              <input type="email" required value={draft.recipient} onChange={(event) => setDraft({ ...draft, recipient: event.target.value })} />
            </label>
            <label>Google Calendar ID
              <input required value={draft.calendarId} onChange={(event) => setDraft({ ...draft, calendarId: event.target.value })} />
            </label>
            <label>Run rule
              <select value={draft.schedule.mode} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, mode: event.target.value === "startup" ? "startup" : "interval" } })}>
                <option value="interval">Repeat on schedule</option><option value="startup">Once when DeskPilot starts / is enabled</option>
              </select>
            </label>
            {draft.schedule.mode === "interval" ? <>
              <label>Check interval (minutes)
                <input type="number" min={1} max={1440} required value={draft.schedule.intervalMinutes} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, intervalMinutes: Number(event.target.value) } })} />
              </label>
              <fieldset><legend>Run on these weekdays (local PC time)</legend>
                {days.map((day, i) => <label key={day}><input type="checkbox" checked={draft.schedule.weekdays.includes(i)} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, weekdays: event.target.checked ? [...draft.schedule.weekdays, i] : draft.schedule.weekdays.filter((value) => value !== i) } })} />{day}</label>)}
              </fieldset>
              <div className="desktopServiceTimes">
                <label>From<input type="time" required value={draft.schedule.from} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, from: event.target.value } })} /></label>
                <label>Until<input type="time" required value={draft.schedule.to} onChange={(event) => setDraft({ ...draft, schedule: { ...draft.schedule, to: event.target.value } })} /></label>
              </div>
            </> : null}
            <p>Only Saturday bookings for Tischfräse, Hobel and Kreissäge. One person per distinct booking email.</p>
            <p>Google OAuth must be configured locally. Runs while DeskPilot is running, including in the tray.</p>
            {service?.message ? <p role="status">{service.message}</p> : null}
            {service?.lastRun ? <p>Last check: {new Date(service.lastRun).toLocaleString()}</p> : null}
            {error ? <p role="alert">{error}</p> : null}
            <div className="desktopServiceDialogActions">
              <button type="button" disabled={busy || !service?.config.enabled || service.status === "running"} onClick={async () => {
                setBusy(true); setError("");
                try { updateState(await window.deskPilot.runBookingService()); }
                catch { setError("Could not run service."); }
                finally { setBusy(false); }
              }}>Run saved settings now</button>
              <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
              <button type="submit" disabled={busy}>Save</button>
            </div>
          </form>
        </dialog>
      ) : null}
    </main>
  );
}
