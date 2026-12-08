import { describe, expect, it } from "vitest";

import { clearSessionMarker, readSessionMarker, writeSessionMarker } from "@/lib/auth-session";
import { makeDemoState, restoreFacilityState } from "@/lib/facilitycare";

describe("restoreFacilityState", () => {
  it("restores a saved authenticated session", () => {
    const saved = makeDemoState();
    saved.isAuthenticated = true;
    saved.currentUserId = "USR-001";
    saved.role = "admin";

    const next = restoreFacilityState(saved, null, null);

    expect(next.isAuthenticated).toBe(true);
    expect(next.currentUserId).toBe("USR-001");
    expect(next.role).toBe("admin");
  });

  it("recovers a session from the marker when the workspace blob was signed out", () => {
    const wiped = makeDemoState();

    const next = restoreFacilityState(wiped, null, "USR-010");

    expect(next.isAuthenticated).toBe(true);
    expect(next.currentUserId).toBe("USR-010");
    expect(next.role).toBe("student");
  });

  it("keeps a sign-in that happened before hydration finished", () => {
    const live = makeDemoState();
    live.isAuthenticated = true;
    live.currentUserId = "USR-000";
    live.role = "sys_admin";

    const next = restoreFacilityState(makeDemoState(), live, null);

    expect(next.isAuthenticated).toBe(true);
    expect(next.currentUserId).toBe("USR-000");
    expect(next.role).toBe("sys_admin");
  });

  it("stays signed out when the marked account is inactive", () => {
    const saved = makeDemoState();
    saved.users = saved.users.map((user) => (user.id === "USR-001" ? { ...user, active: false } : user));

    const next = restoreFacilityState(saved, null, "USR-001");

    expect(next.isAuthenticated).toBe(false);
    expect(next.currentUserId).toBeNull();
  });

  it("does not authenticate when nothing is stored", () => {
    const next = restoreFacilityState(null, null, null);

    expect(next.isAuthenticated).toBe(false);
    expect(next.currentUserId).toBeNull();
  });
});

describe("session marker", () => {
  it("round-trips the signed-in user id and clears it", () => {
    writeSessionMarker("USR-001");
    expect(readSessionMarker()).toBe("USR-001");
    clearSessionMarker();
    expect(readSessionMarker()).toBeNull();
  });
});
