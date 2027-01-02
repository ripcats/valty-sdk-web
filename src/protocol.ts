/** Browser package entry point. The core and the Layer codec have separate WASM modules. */
import { initValtyProtocol as initCore, registerErrorNames, protocolLimits } from "./core.js";
import initLayer, { encode_request, decode_payload } from "./valty_layer_wasm.js";
import * as L from "./layer-3.js";
export * from "./core.js";
export * from "./layer-3.js";

registerErrorNames(L.ErrorCode);

export async function initValtyProtocol(coreUrl?: RequestInfo | URL, layerUrl?: RequestInfo | URL) {
  await Promise.all([initCore(coreUrl), initLayer({ module_or_path: layerUrl })]);
  if (protocolLimits.layerVersion() !== 3) throw new Error("Expected Layer 3");
}

import type { Requests, Responses } from "./methods.js";
export type { Requests, Responses } from "./methods.js";
export type Payloads = Responses & {
  "auth.loginAccepted": L.AuthSession;
  "sync.update": L.Update;
  "sessions.revoked": undefined;
  "system.pushReady": undefined;
};

export function encodeRequest<M extends keyof Requests>(
  method: M, ...args: Requests[M] extends undefined ? [] : [Requests[M]]
): Uint8Array {
  if (method === "account.setPrivacy") {
    const { changes } = args[0] as L.AccountSetPrivacyRequest;
    const visibility = (value: L.PrivacyVisibility) => {
      if (value !== L.PrivacyVisibility.Nobody && value !== L.PrivacyVisibility.Everybody) throw new RangeError("Invalid privacy setting");
      return L.PrivacyVisibility[value];
    };
    return encode_request(method, {
      changes: changes.map(({ kind, value }) => ({ [kind]: { value: visibility(value) } })),
    });
  }
  return encode_request(method, args[0]);
}

function session(value: L.AuthSession): L.AuthSession {
  return { ...value, sealed_session: new Uint8Array(value.sealed_session) };
}


// serde represents externally tagged variants as single-key objects.
function variant(value: Record<string, object>) {
  const [kind, fields] = Object.entries(value)[0];
  return { kind, ...fields };
}

function privacy(value: { phone: keyof typeof L.PrivacyVisibility; discover_by_phone: keyof typeof L.PrivacyVisibility }): L.PrivacySettings {
  return { phone: L.PrivacyVisibility[value.phone], discover_by_phone: L.PrivacyVisibility[value.discover_by_phone] };
}

type WireUser = Omit<L.User, "kind" | "status" | "warning"> & {
  kind: keyof typeof L.AccountKind;
  status: keyof typeof L.AccountStatus;
  warning?: keyof typeof L.AccountWarning;
};

function profile(value: WireUser): L.User {
  return {
    ...value,
    kind: L.AccountKind[value.kind],
    status: L.AccountStatus[value.status],
    warning: value.warning == null ? undefined : L.AccountWarning[value.warning],
  };
}

function update(value: { revision: bigint; timestamp: bigint; event: Record<string, object> }): L.Update {
  if ("ProfileUpdated" in value.event) {
    const { user } = value.event.ProfileUpdated as { user: WireUser };
    return { ...value, event: { kind: "ProfileUpdated", user: profile(user) } };
  }
  if ("PrivacyUpdated" in value.event) {
    const { settings } = value.event.PrivacyUpdated as { settings: Parameters<typeof privacy>[0] };
    return { ...value, event: { kind: "PrivacyUpdated", settings: privacy(settings) } };
  }
  return { ...value, event: variant(value.event) as L.Event };
}

export function decodePayload<M extends keyof Payloads>(method: M, data: Uint8Array): Payloads[M] {
  let value = decode_payload(method, data);
  switch (method) {
    case "user.get":
    case "user.getMe":
    case "user.resolvePhone":
    case "user.updateMe": value = profile(value); break;
    case "account.getPrivacy": value = privacy(value); break;
    case "sync.update": value = update(value); break;
    case "sync.getDifference":
      value = typeof value === "string" ? { kind: value } : variant(value);
      if (value.kind === "Changes") value.updates = value.updates.map(update);
      break;
    case "auth.verifyCode":
      value = value.Success
        ? { kind: "Success", session: session(value.Success.session) }
        : { kind: "SignupRequired", details: value.SignupRequired.details };
      break;
    case "auth.loginAccepted":
    case "auth.signUp": value = session(value); break;
    case "session.resume": value = L.SessionResumeResult[value as keyof typeof L.SessionResumeResult]; break;
    case "storage.getFile":
    case "system.ping": value.data = new Uint8Array(value.data); break;
  }
  return value;
}

/** One instance per signed-in account. Call invalidate on reset/logout.
 * Feed only ordered, deduplicated ProfileUpdated events to applyEvent. */
export class OwnProfile {
  private generation = 0;
  constructor(private readonly save: (user: L.User) => void) {}

  invalidate(): void {
    this.generation++;
  }

  applyEvent(user: L.User): void {
    this.invalidate();
    this.save(user);
  }

  /** Discard a late RPC result after a newer request, push or reset. */
  async request(load: () => Promise<L.User>): Promise<boolean> {
    const generation = ++this.generation;
    const user = await load();
    if (generation !== this.generation) return false;
    this.save(user);
    return true;
  }
}
