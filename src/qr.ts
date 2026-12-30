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

const prefix = "valty://login?token=";
export function loginURL(token: Uint8Array) {
  if (token.length !== 32)
    throw new ValtyValidationError("token", "InvalidLength");
  return (
    prefix +
    btoa(String.fromCharCode(...token))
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
    throw new ValtyValidationError("url", "LoginTokenInvalid");
  const encoded = url
    .slice(prefix.length)
    .replaceAll("-", "+")
    .replaceAll("_", "/");
  const token = Uint8Array.from(atob(encoded + "="), (c) => c.charCodeAt(0));
  if (loginURL(token) !== url)
    throw new ValtyValidationError("url", "LoginTokenInvalid");
  return { token };
}
