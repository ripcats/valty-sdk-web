# Valty Web SDK

**English** · [Русский](https://github.com/ripcats/valty-sdk-web/blob/main/README.ru.md)

`@valty-sdk/web` · **3.3.1** · Layer 3 · TypeScript · WebAssembly

Build a browser client for Valty with a single connection per account. The SDK handles the encrypted handshake, request routing, session recovery and ordered updates. All 22 RPCs are typed. The package has no runtime dependencies.

[Quick start](#start) · [Sign in](#auth) · [Storage](#storage) · [RPCs](#rpc) · [Events](#events) · [Raw API](#raw) · [Troubleshooting](#errors)

<a id="start"></a>
## Quick start

```sh
npm install --save-exact @valty-sdk/web@3.3.1
```

Use a browser with ES modules, WebAssembly and WebSocket. Serve your app over **HTTPS**. Supply the numeric ID and Base64URL hash assigned to your application. The version belongs to your app.

```ts
import { ValtyClient } from "@valty-sdk/web";

export async function connectAccount(id: number, hash: string) {
  const client = new ValtyClient({
    dc: 1,
    app: { id, hash, version: "1.0.0" },
    storage: "indexedDB",
    namespace: "account-1",
  });

  client.on("sessions.revoked", () => console.info("Session ended"));
  client.on("error", (error) => console.error(error));
  await client.connect();

  if (client.authorized) {
    const me = await client.user.getMe();
    console.log(me.first_name);
  }

  return client;
}
```

Call `const client = await connectAccount(appId, appHash)` once per account. The examples below use this client. **Connected** means the handshake succeeded. **Authorized** means the server accepted a session. A new browser can connect before the user signs in.

To verify connectivity without signing in, send a ping.

```ts
const pong = await client.system.ping({ data: Uint8Array.of(1, 2, 3) });
console.log(pong.server_ts);
```

<a id="auth"></a>

## Upgrading to SDK 2

Remove `url` and `pinnedServerKey`. Omit `dc` or pass `dc: 1`. Only DC1 is registered. Use `handshake.finish(serverHello)` or `client.finishHandshake(serverHello)` in the low-level API. WASM verifies the signature against the selected DC key. A failed signature closes the connection. Deploy JS and both WASM modules together from a trusted package.

Keep the app ID, namespace, origin and storage unchanged. The SDK migrates the official SDK 1 session to DC1 on first access. Custom endpoints are excluded.

The WASM client embeds this public Ed25519 verification key for DC1 (hex)

```text
58cfdfe5b670ca00b2d228ed8d269467ce4b8819c07b6109d9418bb995cc7f92
```

## Sign in or create an account

Run this flow only if `client.authorized` is false. Keep the handle from the first step until the user enters the five-digit code. Keep the code as a string to preserve leading zeroes.

```ts
async function signIn(
  client: ValtyClient,
  phone: string,
  readCode: () => Promise<string>,
  readFirstName: () => Promise<string>,
) {
  const { code_handle } = await client.auth.sendCode(phone);
  const result = await client.auth.verifyCode({
    code_handle,
    code: await readCode(),
  });

  if (result.kind === "SignupRequired") {
    await client.auth.signUp({
      signup_handle: result.details.signup_handle,
      first_name: await readFirstName(),
    });
  }

  return client.user.getMe();
}
```

The SDK completes authorization and saves the session automatically. To import a previous session, call `client.session.resume({ sealed_session })` with its 49 bytes on a connected, signed-out client. Compare the result with `SessionResumeResult.Resumed` before deleting the original copy.

### Input normalization

Include the country code. The SDK removes common formatting, rejects letters, trims names and treats a blank last name as absent. Validation happens before sending a request. The server still validates all fields.

```ts
import { utils } from "@valty-sdk/web";

utils.normalizePhone("+1 (202) 555-0142"); // "12025550142"
utils.normalizeCode("01 234");              // "01234"
utils.isValidPhone("+7abc");                // false
```

## QR sign-in

On the new device call this after connect(). Supply your own QR renderer. It receives a new link every 30 seconds. To cancel, call controller.abort() to close the connection.

```ts
const controller = new AbortController();
const session = await desktop.auth.loginWithQR({
  signal: controller.signal,
  onQR: ({ url, expiresAt }) => renderQRCode(url, Number(expiresAt) * 1000),
});
```

On the signed-in device, display the app, device and optional location. Only approve a login you started yourself.

```ts
const preview = await phone.auth.previewQR(scannedUrl);
if (await confirmLogin(preview)) {
  await phone.auth.acceptQR(scannedUrl);
}
```

At the RPC level, `auth.createLoginHandle` returns `login_handle` (32 bytes) and `expires_at`. Pass `{ login_handle }` to `auth.previewLoginHandle` and `auth.acceptLoginHandle`. The link `valty://login?handle=...` uses unpadded Base64URL. The helpers `loginWithQR`, `previewQR` and `acceptQR` handle this conversion automatically.

On `auth.loginAccepted`, the SDK saves AuthSession and automatically sends `auth.confirmLogin` over the same connection. The server allows 10 seconds from push transmission. Only a successful confirmation creates the session and starts sync. If the reply is lost, reconnect with the saved credentials. If confirmation never reached the server, scan a new code. Keep the one-time link out of logs. Scan a new code on `LoginHandleInvalid`. Use a trusted session on `SessionTooFresh`.

<a id="storage"></a>

## Sessions and storage

| storage | Survives reload | When to use |
|---|---|---|
| `"memory"` | No | Default. Use on shared devices. |
| `"indexedDB"` | Yes | Asynchronous storage for returning users. |
| `"localStorage"` | Yes | Simple persistent storage with synchronous browser writes. |
| `ValtyStorage` | Adapter dependent | Implement asynchronous get, set and remove. |

Storage keys include the DC ID, app ID and namespace. Use a different stable namespace for each account. Two tabs with identical settings share a record. Concurrent writes use the last saved value.

> **Privacy** — Persistent storage includes the session credential, session and account IDs and, with automatic sync, the profile including phone number and revision. Scripts running on the same origin can read this data. Avoid logging credentials or sharing the origin with untrusted scripts. The SDK does not save SMS codes.

| Action | Local record | Server session |
|---|---|---|
| `client.close()` | Kept | Active |
| `await client.clearSession()` | Deleted | Active |
| `await client.logout()` | Deleted after success | Revoked |
| Server revocation or expired session | Deleted upon notification or failed resume | Invalid |

Use close when leaving a screen and logout for an explicit sign-out. Logout requires a connection.

<a id="rpc"></a>

## RPC reference

Each group is available on `client`. Empty requests take no arguments. Binary fields use Uint8Array and 64-bit integers use bigint. A hidden phone number is undefined.

| API | RPC |
|---|---|
| `system` | `ping` |
| `auth` | `sendCode`, `verifyCode`, `signUp`, `createLoginHandle`, `previewLoginHandle`, `acceptLoginHandle`, `confirmLogin` |
| `session` | `resume` |
| `sessions` | `list`, `revoke`, `revokeAll` |
| `user` | `getMe`, `get`, `resolvePhone`, `updateMe` |
| `account` | `getPrivacy`, `setPrivacy`, `getSessionTTL`, `setSessionTTL` |
| `sync` | `getState`, `getDifference` |

### Change only one privacy setting

This example hides the phone number and leaves discovery by phone unchanged. Build the session timeout selector from the server's options.

```ts
import { PrivacyVisibility } from "@valty-sdk/web";

await client.account.setPrivacy({
  changes: [{ kind: "Phone", value: PrivacyVisibility.Nobody }],
});

const { days, options } = await client.account.getSessionTTL();
if (days !== 30 && options.includes(30)) {
  await client.account.setSessionTTL(30);
}
```

<a id="events"></a>

## Events and recovery

Subscribe before connecting. Every subscription returns a function that removes it.

```ts
const off = client.on("ProfileUpdated", ({ user }) => {
  console.log(user.first_name);
});

client.on("sync.reset", ({ revision }) => console.log(revision));
client.on("disconnected", (error) => console.warn(error.message));

// Call when the view is disposed.
off();
```

- Connection events include connected, disconnected, reconnecting, authorized and error.
- Server pushes include system.pushReady, sessions.revoked and sync.update. Subscribe to individual changes through ProfileUpdated, PrivacyUpdated, SessionCreated, SessionUpdated or SessionRemoved. Applying both representations to the same store duplicates work.
- The SDK restores missing updates from the saved revision. It saves the profile and cursor together. On sync.reset, reload any visible screens that cache their own data. Use `client.profile` and `client.revision` for the latest local snapshot.
- Set `autoSync: false` for an application-managed cursor. Set `reconnect: false` to disable reconnects. Interrupted RPCs are never replayed automatically.

<a id="raw"></a>
## Raw API and custom transports

Use raw.invoke for typed calls without normalization. Use raw.request to inspect binary results and handle RPC errors directly.

```ts
const { user_id } = await client.user.getMe();
const user = await client.raw.invoke("user.get", { user_id });

const data = client.raw.encode("user.get", { user_id });
const reply = await client.raw.request("user.get", data);

if (reply.ok) {
  const profile = client.raw.decode("user.get", reply.data);
  console.log(profile.first_name);
} else {
  console.warn(reply.errorCode, reply.retryAfterMs);
}
```

For manual sign-in through raw methods, call `client.raw.authorize()` after the server accepts the session and manage persistence and sync yourself. For a custom transport, import `initValtyProtocol`, `ValtyProtocolClient`, `encodeRequest` and `decodePayload` from `@valty-sdk/web/core`.

<a id="errors"></a>
## Troubleshooting

| Symptom | What to check |
|---|---|
| WebSocket fails to connect | Check HTTPS, DC1 and the JS and WASM versions. DC1 uses `wss://api.ripcats.pw:20543/`. |
| WASM fails to load | Serve both files below with MIME `application/wasm`. Update JS and WASM together. |
| UnsupportedLayer | Match the SDK to the server layer and invalidate cached assets. |
| InvalidCode | Local ValtyValidationError. Enter five digits. No RPC was sent. |
| CodeInvalid | The server rejected the code. Retry with the same code_handle. |
| CodeHandleInvalid | Discard code_handle and offer to request a new code. |
| CodeExpired | The code expired. Offer to request a new one. |
| Forbidden | The operation is not permitted. Do not retry automatically. |
| InvalidAppCredentials | Verify that app.id and app.hash belong to the same registered app. |
| ValtyValidationError | Inspect field and code. Correct the input before retrying. |
| ValtyRpcError | Check code and retryAfterMs. For RateLimited wait before retrying. |
| ValtyStorageError | Check browser storage permissions and quota. |

### Hosting WebAssembly

The package resolves both assets relative to their JS modules. If a bundler moves them, pass the URLs through the first client's wasm option. All clients on the page reuse those modules.

```ts
const wasm = {
  core: "/assets/valty_protocol_wasm_bg.wasm",
  layer: "/assets/valty_layer_wasm_bg.wasm",
};
```


## Profiles in Layer 3

Use `kind` for Service (0) or User (1) and `status` for Available, Frozen or Deleted. Show the badge when `user.verified === true`. Deleted accounts display as Deleted account without a surname, phone or badges.

Compare `user.warning === AccountWarning.Scam` or `user.warning === AccountWarning.Fake` explicitly. A truthiness check misses Scam because its value is 0. Replace the whole profile on ProfileUpdated.

## Release numbering

`X.Y.Z` identifies the SDK generation, schema Layer and build. Run `npm run release` once per release before testing and packing. It reads the active Typikon schema, increments Z on the same Layer and resets Z to zero on a new Layer. Use `npm run release -- --major` to increment X and reset Z. Ordinary builds and repacking preserve the version. Pin the exact npm version for your server Layer.

## Build and test

Use Node.js 24 and npm. The TypeScript client builds independently using the two precompiled WASM modules and their bindings from the SDK build.

```sh
npm ci
npm test
npm pack
```

The tests cover the public types, input validation, storage, ordered updates and WASM initialization. To regenerate the RPC catalog from `schemas/layer-3.typ`, install the Typikon CLI and run `npm run generate`. Changes to the binary schema require a matching WASM codec.

### Files

After sign-in, read transfer limits and upload a Blob. Download is available to sessions of the same account.

```ts
const config = await client.storage.getConfig();
const file = await client.storage.upload(blob, {
  onUpload: upload => saveHandle(upload.upload_handle),
  onProgress: fraction => console.log(fraction),
});
const copy = await client.storage.download(file);
```

Resume in the same session with the original Blob and `{ resume: upload_handle }`. Retry a lost completion response with `completeUpload({ upload_handle })`. Use `cancelUpload({ upload_handle })` to discard an upload. AbortSignal stops scheduling new parts. Low-level `getFile` accepts file_id, access_handle, offset (bigint) and limit and returns an object containing data.

## Profile photo

Upload a still JPEG, PNG or WebP up to 10 MiB. The server crops a centered square and returns a 640×640 WebP. Access is temporary and viewer-specific. On FileHandleInvalid, fetch the profile again. After deletion the avatar field is absent.

```ts
const source = await client.storage.upload(photo);
const avatar = await client.user.setAvatar({ file_id: source.file_id });
const bytes = await client.storage.download(avatar);
const webp = new Blob([bytes], { type: "image/webp" });
```

```ts
await client.user.deleteAvatar();
```
