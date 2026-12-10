import { describe, expect, it } from "vitest";
import { parseAttendance, markAttendanceSynced, PROFILES, ATTENDANCE_KEY, type AttendanceEntry } from "@/lib/attendance";

describe("device-local attendance", () => {
  it("provides teacher and child mock profiles immediately", () => {
    expect(PROFILES.Teacher[0]?.name).toBe("Nomsa Dlamini");
    expect(PROFILES.Child[0]?.name).toBe("Amani Mokoena");
  });
  it("restores clock-in and clock-out records with photos", () => {
    const records = ["In", "Out"].map((action, i) => ({ id: String(i), name: "Nomsa Dlamini", role: "Teacher", timestamp: "2026-10-22T08:00:00.000Z", action, photo: "data:image/jpeg;base64,cGhvdG8=" }));
    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(records));
    expect(parseAttendance(localStorage.getItem(ATTENDANCE_KEY))).toEqual(records.map(record => ({ ...record, syncState: "queued" })));
    localStorage.removeItem(ATTENDANCE_KEY);
  });
  it("keeps records queued until the remote sync acknowledges their IDs", () => {
    const entries: AttendanceEntry[] = [
      { id: "queued-1", name: "Nomsa Dlamini", role: "Teacher", timestamp: "2026-10-22T08:00:00.000Z", action: "In", photo: "data:image/jpeg;base64,cGhvdG8=", syncState: "queued" },
      { id: "queued-2", name: "Amani Mokoena", role: "Child", timestamp: "2026-10-22T08:05:00.000Z", action: "In", photo: "data:image/jpeg;base64,cGhvdG8=", syncState: "queued" },
    ];
    expect(markAttendanceSynced(entries, ["queued-1"]).map(entry => entry.syncState)).toEqual(["synced", "queued"]);
  });
  it("preserves a previously synced state when restoring records", () => {
    const record = { id: "1", name: "Nomsa Dlamini", role: "Teacher", timestamp: "2026-10-22T08:00:00.000Z", action: "In", photo: "data:image/jpeg;base64,cGhvdG8=", syncState: "synced" };
    expect(parseAttendance(JSON.stringify([record]))[0]?.syncState).toBe("synced");
  });
  it("rejects malformed or non-image records", () => {
    expect(parseAttendance(JSON.stringify([{ id: "1", name: "Test", role: "Child", timestamp: "2026-10-22", action: "In", photo: "javascript:alert(1)" }]))).toEqual([]);
    expect(() => parseAttendance("not json")).toThrow();
    expect(parseAttendance(null)).toEqual([]);
  });
});