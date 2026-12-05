export type ServiceSchedule = {
  mode: "interval" | "startup";
  intervalMinutes: number;
  weekdays: number[];
  from: string;
  to: string;
};

export type BookingServiceConfig = {
  enabled: boolean;
  recipient: string;
  calendarId: string;
  schedule: ServiceSchedule;
};

export type ServiceState = {
  id: "hobbyhimmel-calendar";
  name: string;
  config: BookingServiceConfig;
  status: "disabled" | "unconfigured" | "idle" | "running" | "error";
  lastRun: string | null;
  message: string;
};

export const defaultBookingServiceConfig: BookingServiceConfig = {
  enabled: false,
  recipient: "",
  calendarId: "primary",
  schedule: { mode: "interval", intervalMinutes: 5, weekdays: [0, 1, 2, 3, 4, 5, 6], from: "00:00", to: "23:59" }
};

export type GoogleConnection = { connected: boolean; connecting: boolean; account: string | null; message: string };
export type GoogleClientInput = { clientId: string; clientSecret: string };
