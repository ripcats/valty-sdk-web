import { ValtyClient, PrivacyVisibility, type User } from "@valty-sdk/web";
import { ValtyProtocolClient } from "@valty-sdk/web/core";
declare const client: ValtyClient;
const u: Promise<User> = client.user.get("100001");
client.user.get({ user_id: 100001 });
client.auth.sendCode("+7 (999) 123-45-67");
client.account.setSessionTTL(30);
client.account.setPrivacy({
  changes: [{ kind: "Phone", value: PrivacyVisibility.Nobody }],
});
client.on("SessionCreated", (e) => e.session.app.name);
client.raw.invoke("user.get", { user_id: 100001 });
client.raw.invoke("user.getMe");
new ValtyProtocolClient();
// @ts-expect-error Raw input must use the wire structure.
client.raw.invoke("user.get", "100001");
// @ts-expect-error user.getMe is empty.
client.user.getMe({});
// @ts-expect-error Unknown change.
client.account.setPrivacy({ changes: [{ kind: "Other", value: 0 }] });
// @ts-expect-error No bulk lookup.
client.user.getMany([]);

// @ts-expect-error Verification is server-controlled.
client.user.updateMe({ first_name: "A", verified: true });
declare const app: import("@valty-sdk/web/core").ClientAppInput;
new ValtyClient({ app, dc: 1 });
// @ts-expect-error Only the registered DC is allowed.
new ValtyClient({ app, url: "wss://example.org/" });
// @ts-expect-error No public-key override.
new ValtyClient({ app, pinnedServerKey: new Uint8Array(32) });
// @ts-expect-error No caller-selected handshake key.
new ValtyProtocolClient().finishHandshake(new Uint8Array(), new Uint8Array(32));
client.auth.loginWithQR({
  onQR: ({ url, expiresAt }) => {
    const a: string = url;
    const b: bigint = expiresAt;
  },
});
client.auth.previewQR("valty://login?handle=...");
client.auth.acceptQR("valty://login?handle=...");
client.on("auth.loginAccepted", (session) => session.session_id);
