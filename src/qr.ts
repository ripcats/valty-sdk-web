import { ValtyValidationError } from "./errors.js";

export interface LoginQR {
  url: string;
  /** Unix time in seconds. */
  expiresAt: bigint;
}
export interface LoginWithQROptions {
  onQR: (qr: LoginQR) => void | Promise<void>;
  /** Cancelling closes the unauthenticated connection and invalidates its QR code. */
  signal?: AbortSignal;
}

const prefix = "valty://login?handle=";
export function loginURL(login_handle: Uint8Array) {
  if (login_handle.length !== 32)
    throw new ValtyValidationError("login_handle", "InvalidLength");
  return (
    prefix +
    btoa(String.fromCharCode(...login_handle))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "")
  );
}

export function parseLoginURL(url: string) {
  if (
    typeof url !== "string" ||
    !url.startsWith(prefix) ||
    !/^[A-Za-z0-9_-]{43}$/.test(url.slice(prefix.length))
  )
    throw new ValtyValidationError("url", "LoginHandleInvalid");
  const encoded = url
    .slice(prefix.length)
    .replaceAll("-", "+")
    .replaceAll("_", "/");
  const login_handle = Uint8Array.from(atob(encoded + "="), (c) => c.charCodeAt(0));
  if (loginURL(login_handle) !== url)
    throw new ValtyValidationError("url", "LoginHandleInvalid");
  return { login_handle };
}
