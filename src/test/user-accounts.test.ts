import { describe, expect, it } from "vitest";

import {
  accountDeleteError,
  accountSaveError,
  demoPersonnel,
  demoReports,
  demoUsers,
  findLoginAccount,
  loginFailure,
  mergeSavedUsers,
  nextUserId,
  normalizeAccount,
  type DemoUser,
} from "@/lib/facilitycare";

const snapshot = {
  users: demoUsers,
  personnel: demoPersonnel,
  currentUserId: "USR-000",
};

function account(overrides: Partial<DemoUser> = {}): DemoUser {
  return {
    id: "USR-100",
    username: "new.user",
    password: "secret1",
    name: "New User",
    email: "new.user@smartfacility.edu",
    role: "reporter",
    active: true,
    personnelId: null,
    ...overrides,
  };
}

describe("User account rules", () => {
  it("assigns the next id after the highest existing account", () => {
    expect(nextUserId(demoUsers)).toBe("USR-013");
    expect(nextUserId([...demoUsers, account({ id: "USR-040" })])).toBe("USR-041");
  });

  it("rejects duplicate usernames, duplicate emails, and short passwords", () => {
    expect(accountSaveError(account({ username: "Admin" }), snapshot)).toMatch(/username/i);
    expect(accountSaveError(account({ email: "ADMIN@smartfacility.edu" }), snapshot)).toMatch(/email/i);
    expect(accountSaveError(account({ password: "ab" }), snapshot)).toMatch(/password/i);
  });

  it("requires a unique personnel link for maintenance accounts", () => {
    const withExtraPersonnel = { ...snapshot, personnel: [...demoPersonnel, { id: "PER-009" }] };
    expect(accountSaveError(account({ role: "maintenance", personnelId: null }), withExtraPersonnel)).toMatch(/personnel/i);
    expect(accountSaveError(account({ role: "maintenance", personnelId: "PER-001" }), withExtraPersonnel)).toMatch(/already linked/i);
    expect(accountSaveError(account({ role: "maintenance", personnelId: "PER-009" }), withExtraPersonnel)).toBeNull();
  });

  it("keeps at least one active system administrator and blocks self-deactivation", () => {
    const onlyAdmin = demoUsers.find((user) => user.id === "USR-000");
    expect(onlyAdmin).toBeTruthy();
    expect(accountSaveError({ ...onlyAdmin!, active: false }, snapshot)).toMatch(/signed in|system administrator/i);
    expect(accountSaveError({ ...onlyAdmin!, role: "admin" }, snapshot)).toMatch(/system administrator/i);
  });

  it("signs in with username or email and rejects a missing or wrong password", () => {
    const byUsername = findLoginAccount(demoUsers, "SYSADMIN");
    const byEmail = findLoginAccount(demoUsers, "admin@smartfacility.edu");
    expect(byUsername?.id).toBe("USR-000");
    expect(byEmail?.id).toBe("USR-001");
    expect(findLoginAccount(demoUsers, "Facility Administrator")).toBeUndefined();
    expect(loginFailure(byUsername, "sysadmin")).toBeNull();
    expect(loginFailure(byUsername, "wrong")).toBe("Invalid credentials");
    expect(loginFailure({ ...byUsername!, active: false }, "sysadmin")).toMatch(/inactive/i);
  });

  it("stores usernames in lowercase and accepts student and staff accounts", () => {
    expect(normalizeAccount(account({ username: "New.User" })).username).toBe("new.user");
    expect(accountSaveError(account({ role: "student" }), snapshot)).toBeNull();
    expect(accountSaveError(account({ role: "staff", username: "faculty.user", email: "faculty.user@smartfacility.edu" }), snapshot)).toBeNull();
  });

  it("keeps the signed-in role unchanged and protects open technician work", () => {
    const facilityAdmin = demoUsers.find((user) => user.id === "USR-001");
    const technician = demoUsers.find((user) => user.id === "USR-002");
    expect(facilityAdmin && technician).toBeTruthy();
    expect(accountSaveError({ ...facilityAdmin!, role: "student" }, { ...snapshot, currentUserId: "USR-001" })).toMatch(/signed in/i);
    expect(accountSaveError({ ...technician!, active: false }, { ...snapshot, reports: demoReports })).toMatch(/work order/i);
    expect(accountSaveError({ ...technician!, role: "student", personnelId: null }, { ...snapshot, reports: demoReports })).toMatch(/work order/i);
  });

  it("keeps edited built-in accounts and custom accounts when reloading saved state", () => {
    const editedAdmin = { ...demoUsers[1]!, name: "Campus Admin", password: "changed-password", email: "campus.admin@smartfacility.edu" };
    const custom = account();
    const merged = mergeSavedUsers(demoUsers, [editedAdmin, custom]);
    expect(merged.find((user) => user.id === "USR-001")).toMatchObject({
      name: "Campus Admin",
      password: "changed-password",
      email: "campus.admin@smartfacility.edu",
    });
    expect(merged.find((user) => user.id === "USR-100")?.username).toBe("new.user");
    expect(merged.find((user) => user.id === "USR-000")?.username).toBe("sysadmin");
  });

  it("blocks deleting self, last active sys_admin, or technicians with open work, while allowing safe deletes", () => {
    expect(accountDeleteError("USR-000", snapshot)).toMatch(/signed in/i);
    expect(accountDeleteError("USR-000", { ...snapshot, currentUserId: "USR-001" })).toMatch(/system administrator/i);
    expect(accountDeleteError("USR-002", { ...snapshot, reports: demoReports })).toMatch(/work order/i);
    expect(accountDeleteError("USR-010", { ...snapshot, reports: demoReports })).toBeNull();
  });
});
