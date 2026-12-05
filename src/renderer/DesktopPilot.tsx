import { Keyboard, Settings, Workflow } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { defaultBookingServiceConfig, type BookingServiceConfig, type ServiceState, type GoogleConnection } from "../shared/services";

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function DesktopPilot() {
  const [services, setServices] = useState<ServiceState[]>([]);
  const [draft, setDraft] = useState<BookingServiceConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [connection, setConnection] = useState<GoogleConnection | null>(null);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const api = window.deskPilot;
    if (!api?.listServices) return;
    let active = true;
    const refresh = () => {
      void api.listServices().then((items) => {
        if (active) setServices(items);
      }).catch(() => { if (active) setError("Could not load services."); });
    };
    refresh();
    const timer = window.setInterval(refresh, 2000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (draft && !dialog.current?.open) {
      dialog.current?.showModal();
      void window.deskPilot?.googleConnection().then(setConnection).catch(() => setError("Could not load Google connection."));
    }
  }, [draft]);

  function updateState(state: ServiceState) {
    setServices((previous) => previous.some((item) => item.id === state.id)
      ? previous.map((item) => item.id === state.id ? state : item) : [...previous, state]);
  }

  async function save(config: BookingServiceConfig, close = false) {
    setBusy(true);
    setError("");
    try {
      const api = window.deskPilot;
      if (!api) throw new Error("Services require Electron.");
      updateState(await api.updateBookingService(config));
      if (close) { dialog.current?.close(); setDraft(null); }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save service.");
    } finally { setBusy(false); }
  }

  async function connect() {
    const api = window.deskPilot;
    if (!api) return;
    setAuthBusy(true); setError("");
    try { setConnection(await api.connectGoogle({ clientId, clientSecret })); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Google connection failed."); }
    finally { setAuthBusy(false); setClientSecret(""); setClientId(""); }
  }
  async function disconnect() {
    const api = window.deskPilot;
    if (!api) return;
    setAuthBusy(true); setError("");
    try { setConnection(await api.disconnectGoogle()); }
    catch { setError("Could not disconnect Google."); }
    finally { setAuthBusy(false); }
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
        <dialog ref={dialog} className="desktopServiceDialog" aria-label="Service settings" onClose={() => { setDraft(null); setClientSecret(""); setClientId(""); void window.deskPilot?.cancelGoogle(); }}>
          <h2>Hobbyhimmel Calendar Sync</h2>
          <form onSubmit={(event) => { event.preventDefault(); void save(draft, true); }}>
            <fieldset><legend>Local Google connection</legend>
              <p>{connection?.connected ? "Connected: " + connection.account : "Not connected"}</p>
              {connection?.connected ? <button type="button" disabled={authBusy} onClick={() => void disconnect()}>Disconnect Google</button> : <>
                <p>Use your own Google Cloud Desktop OAuth client. Enable Gmail API and Calendar API first.</p>
                <label>OAuth client ID<input value={clientId} onChange={(event) => setClientId(event.target.value)} autoComplete="off" disabled={authBusy} /></label>
                <label>OAuth client secret<input type="password" value={clientSecret} onChange={(event) => setClientSecret(event.target.value)} autoComplete="off" disabled={authBusy} /></label>
                <button type="button" disabled={authBusy || !clientId.trim() || !clientSecret.trim()} onClick={() => void connect()}>Connect Google in browser</button>
                {authBusy ? <button type="button" onClick={() => void window.deskPilot?.cancelGoogle()}>Cancel sign-in</button> : null}
              </>}
              {connection?.message ? <p role="status">{connection.message}</p> : null}
            </fieldset>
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
                try { const api = window.deskPilot; if (!api) throw new Error("Services require Electron."); updateState(await api.runBookingService()); }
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
