import { ValtyValidationError } from "./errors.js";
import type { Requests } from "./methods.js";
export type Method = keyof Requests;
type Inputs = {
  "auth.sendCode": string;
  "user.resolvePhone": string;
  "user.get": string | number | { user_id: string };
  "account.setSessionTTL": number;
};
export type Input<M extends Method> =
  Requests[M] | (M extends keyof Inputs ? Inputs[M] : never);
function invalid(field: string, code: string): never {
  throw new ValtyValidationError(field, code);
}
function normalizePhone(phone: string) {
  if (typeof phone !== "string") invalid("phone", "InvalidPhone");
  const raw = phone.trim();
  if (
    !/^\+?[0-9() .\u00a0\u202f\u2009\-]+$/.test(raw) ||
    /[()]/.test(raw.replace(/\([0-9 ]+\)/g, ""))
  )
    invalid("phone", "InvalidPhone");
  const digits = raw.replace(/\D/g, "");
  if (!/^[1-9]\d{0,14}$/.test(digits)) invalid("phone", "InvalidPhone");
  return digits;
}
function normalizeCode(code: string) {
  if (typeof code !== "string") invalid("code", "InvalidCode");
  const digits = code.replace(/[ \u00a0\u202f\u2009-]/g, "");
  if (!/^\d{5}$/.test(digits)) invalid("code", "InvalidCode");
  return digits;
}
function name(value: unknown, field: string) {
  if (typeof value !== "string") invalid(field, "InvalidName");
  const v = value.trim();
  if (
    (field === "first_name" && !v) ||
    new TextEncoder().encode(v).length > 128
  )
    invalid(field, "InvalidName");
  return v;
}
export const utils = {
  normalizePhone,
  normalizeCode,
  isValidPhone(phone: string) {
    try {
      normalizePhone(phone);
      return true;
    } catch {
      return false;
    }
  },
};
export function normalize(method: Method, value: unknown): unknown {
  const r = (value ?? {}) as Record<string, unknown>;
  const exact = (field: string, length: number) => {
    const data = r[field];
    if (!(data instanceof Uint8Array) || data.length !== length)
      invalid(field, "InvalidLength");
  };
  switch (method) {
    case "session.resume":
      exact("sealed_session", 49);
      return { sealed_session: (r.sealed_session as Uint8Array).slice() };
    case "sessions.revoke":
      exact("session_id", 16);
      return { session_id: (r.session_id as Uint8Array).slice() };
    case "sessions.revokeAll":
      if (typeof r.keep_current !== "boolean")
        invalid("keep_current", "InvalidBoolean");
      return { keep_current: r.keep_current };
    case "sync.getDifference":
      if (
        typeof r.revision !== "bigint" ||
        r.revision < 0n ||
        r.revision > 0xffffffffffffffffn
      )
        invalid("revision", "InvalidRevision");
      return value;
    case "system.ping":
      if (!(r.data instanceof Uint8Array)) invalid("data", "InvalidBytes");
      return value;
    case "user.resolvePhone":
    case "auth.sendCode":
      return {
        phone: normalizePhone(
          typeof value === "string" ? value : (r.phone as string),
        ),
      };
    case "auth.previewLoginHandle":
    case "auth.acceptLoginHandle":
      exact("login_handle", 32);
      return { login_handle: r.login_handle };
    case "auth.verifyCode":
      exact("code_handle", 32);
      return { ...r, code: normalizeCode(r.code as string) };
    case "user.get": {
      const id = typeof value === "object" ? r.user_id : value;
      if (
        typeof id !== "number" &&
        (typeof id !== "string" || !/^\d+$/.test(id))
      )
        invalid("user_id", "InvalidUserId");
      const n = Number(id);
      if (!Number.isInteger(n) || n < 100000 || n > 0xffffffff)
        invalid("user_id", "InvalidUserId");
      return { user_id: n };
    }
    case "auth.signUp":
    case "user.updateMe":
      if (method === "auth.signUp") exact("signup_handle", 32);
      return {
        ...r,
        first_name: name(r.first_name, "first_name"),
        last_name:
          r.last_name == null
            ? undefined
            : name(r.last_name, "last_name") || undefined,
      };
    case "account.setSessionTTL": {
      const days = typeof value === "number" ? value : r.days;
      if (
        typeof days !== "number" ||
        !Number.isInteger(days) ||
        days < 1 ||
        days > 0xffffffff
      )
        invalid("days", "InvalidDays");
      return { days };
    }
    case "account.setPrivacy": {
      const changes = r.changes;
      if (
        !Array.isArray(changes) ||
        !changes.length ||
        changes.some(
          (c) =>
            !c ||
            !["Phone", "DiscoverByPhone"].includes(c.kind) ||
            ![0, 1].includes(c.value),
        ) ||
        new Set(changes.map((c) => c.kind)).size !== changes.length
      )
        invalid("changes", "InvalidPrivacyChanges");
      return value;
    }
    default:
      return value;
  }
}
