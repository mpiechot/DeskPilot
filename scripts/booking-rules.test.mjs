import test from "node:test";
import assert from "node:assert/strict";
import { parseBooking, groupBookings, scheduleAllows } from "../dist-electron/main/bookingRules.js";
const recipient = "workshop@example.test";
const subject = "Buchung einer Einweisung Tischfräse klein 28.11.2026 | 17:00 - 18:00 | &euro;15.00";
test("Saturday booking uses the correct Berlin winter offset", () => {
  assert.deepEqual(parseBooking(recipient, "Workshop <" + recipient + ">", subject), {
    machine: "Tischfräse", start: "2026-11-28T17:00:00+01:00", end: "2026-11-28T18:00:00+01:00"
  });
});
test("reject other recipients, machines, Sunday, invalid calendar dates and times", () => {
  assert.equal(parseBooking(recipient, "other@example.test", subject), null);
  assert.equal(parseBooking(recipient, "not" + recipient, subject), null);
  for (const invalid of [subject.replace("Tischfräse klein", "Bandsäge"), subject.replace("28.11", "29.11"), subject.replace("28.11", "31.11"), subject.replace("17:00", "24:00"), subject.replace("18:00", "16:00")]) {
    assert.equal(parseBooking(recipient, recipient, invalid), null);
  }
});
test("Hobel and Kreissäge accepted; summer offset and booking aggregation", () => {
  const summer = parseBooking(recipient, recipient, subject.replace("28.11", "18.07").replace("Tischfräse klein", "Hobel"));
  assert.equal(summer.start, "2026-07-18T17:00:00+02:00");
  assert.equal(parseBooking(recipient, recipient, subject.replace("Tischfräse klein", "Kreissäge")).machine, "Kreissäge");
  assert.deepEqual(groupBookings({ mailA: summer, mailB: summer }), [{ slot: summer, count: 2 }]);
});
test("schedule respects weekdays and overnight windows", () => {
  const schedule = { mode: "interval", intervalMinutes: 5, weekdays: [6], from: "22:00", to: "02:00" };
  assert.equal(scheduleAllows(schedule, new Date(2026, 10, 28, 23)), true);
  assert.equal(scheduleAllows(schedule, new Date(2026, 10, 29, 1)), true);
  assert.equal(scheduleAllows(schedule, new Date(2026, 10, 29, 12)), false);
});
