import type { ValtyResponse } from "./core.js";
export class ValtyError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}
export class ValtyRpcError extends ValtyError {
  readonly code: string;
  readonly codeId: number;
  readonly retryAfterMs: number;
  readonly details: Uint8Array;
  constructor(
    readonly method: string,
    r: Extract<ValtyResponse, { ok: false }>,
  ) {
    super(method + " failed: " + r.errorCode);
    this.code = r.errorCode;
    this.codeId = r.errorCodeId;
    this.retryAfterMs = r.retryAfterMs;
    this.details = r.details;
  }
}
export class ValtyValidationError extends ValtyError {
  constructor(
    readonly field: string,
    readonly code: string,
  ) {
    super(field + ": " + code);
  }
}
export class ValtyTransportError extends ValtyError {}
export class ValtyHandshakeError extends ValtyError {
  constructor(
    readonly code: string,
    options?: ErrorOptions,
  ) {
    super(code, options);
  }
}
export class ValtyProtocolError extends ValtyError {}
export class ValtyTimeoutError extends ValtyTransportError {}
export class ValtyStorageError extends ValtyError {}
