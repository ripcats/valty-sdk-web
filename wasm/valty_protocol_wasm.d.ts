/* tslint:disable */
/* eslint-disable */

/**
 * Low-level `EnvelopeCipher` wrapper without connection state machine or request tracking.
 */
export class ValtyCipher {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Decrypts an inbound packet without handling key rotation (`kind` may be `"response"`, `"push"`, or `"rotate_propose"`).
     */
    open_frame(packet: Uint8Array | number[], now_ms: number): ValtyInboundEvent;
    /**
     * Seals an `RpcFrame::Request` with caller-supplied `request_id`, `method`, and raw `data`.
     */
    seal_rpc_request(request_id: bigint, method: string, data: Uint8Array | number[]): Uint8Array;
    /**
     * Current key epoch.
     */
    readonly epoch: number;
}

/**
 * Sans-IO Valty protocol client for WebAssembly / TypeScript.
 */
export class ValtyClient {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Transitions the connection from `Established` to `Authorized`.
     */
    authorize(): void;
    /**
     * Builds and encrypts an RPC `Request` envelope.
     */
    build_request(method: string, data: Uint8Array | number[], now_ms: number): ValtyOutboundRequest;
    /**
     * Explicitly closes the connection and drops cryptographic state.
     */
    close(): void;
    /**
     * Assigned 16-byte `connection_id` after handshake completion.
     */
    connection_id(): Uint8Array | undefined;
    /**
     * Current key epoch after handshake completion.
     */
    epoch(): number | undefined;
    /**
     * Verifies `ServerHello` against the selected DC key and
     * initializes the epoch-0 `EnvelopeCipher`.
     */
    finish_handshake(server_hello_bytes: Uint8Array | number[], now_ms: number): void;
    /**
     * Creates a new client using the browser's CSPRNG (`crypto.getRandomValues`).
     */
    constructor(now_ms: number, dc?: number | null);
    /**
     * Nearest timeout deadline in monotonic milliseconds, or `undefined` if closed.
     */
    next_deadline_ms(): number | undefined;
    /**
     * Marks the arrival of the first byte of a frame for the 60-second frame timeout.
     */
    on_frame_started(now_ms: number): void;
    /**
     * Opens an inbound `Envelope` packet, handling key rotation automatically.
     */
    open_packet(packet: Uint8Array | number[], now_ms: number): ValtyInboundEvent;
    /**
     * Polls timeouts at `now_ms`. Returns the close reason if a timeout expired.
     */
    poll_timeout(now_ms: number): string | undefined;
    /**
     * Handles a `HandshakeError` packet, closes the connection, and returns the rejection code.
     */
    reject_handshake(handshake_error_bytes: Uint8Array | number[], now_ms: number): string;
    /**
     * Starts the handshake and returns `ClientHello` wire bytes.
     */
    start_handshake(app_id: number, app_hash_base64url: string, app_version: string, device_model: string, system_version: string, lang_code: string, now_ms: number): Uint8Array;
    /**
     * Current connection state name.
     */
    state(): string;
    /**
     * Creates a deterministic client seeded with `seed` (intended for tests).
     */
    static with_seed(now_ms: number, seed: bigint, dc?: number | null): ValtyClient;
}

/**
 * Low-level `ClientHandshake` wrapper for manual connection lifecycle management.
 */
export class ValtyHandshake {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Returns the encoded `ClientHello` packet bytes.
     */
    client_hello_bytes(): Uint8Array;
    /**
     * Verifies `ServerHello` against the selected DC key and derives epoch-0 keys.
     */
    finish(server_hello_bytes: Uint8Array | number[]): ValtyHandshakeSession;
    /**
     * Parses a `HandshakeError` packet into a human-readable rejection reason.
     */
    reject(handshake_error_bytes: Uint8Array | number[]): string;
    /**
     * Starts a client handshake using OS randomness and returns `ValtyHandshake`.
     */
    static start(app_id: number, app_hash_b64: string, app_version: string, device_model: string, system_version: string, lang_code: string, dc?: number | null): ValtyHandshake;
    /**
     * Starts a deterministic client handshake using an explicit 64-bit seed.
     */
    static start_with_seed(app_id: number, app_hash_b64: string, app_version: string, device_model: string, system_version: string, lang_code: string, seed: bigint, dc?: number | null): ValtyHandshake;
}

/**
 * Output of a completed low-level [`ValtyHandshake::finish`].
 */
export class ValtyHandshakeSession {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Extracts the low-level [`ValtyCipher`] for encrypting/decrypting frames.
     */
    into_cipher(): ValtyCipher;
    /**
     * 16-byte connection identifier assigned by the server.
     */
    readonly connection_id: Uint8Array;
}

/**
 * Decoded inbound event produced by [`ValtyClient::open_packet`].
 */
export class ValtyInboundEvent {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Payload bytes: response `data`, push `data`, error `details`, or `KeyRotateAccept` packet.
     */
    readonly data: Uint8Array;
    /**
     * Numeric RPC error code when `is_ok` is `false`.
     */
    readonly error_code: number | undefined;
    /**
     * `true` for `RpcResult::Ok`, `"push"`, and `"rotate_accept"`; `false` for `RpcResult::Err`.
     */
    readonly is_ok: boolean;
    /**
     * Event kind: `"response"`, `"push"`, or `"rotate_accept"`.
     */
    readonly kind: string;
    /**
     * RPC method name for `"response"` and `"push"` events.
     */
    readonly method: string | undefined;
    /**
     * Request identifier for `"response"` events.
     */
    readonly request_id: bigint | undefined;
    /**
     * Retry delay in milliseconds for `RateLimited` errors.
     */
    readonly retry_after_ms: number;
}

/**
 * Outbound encrypted RPC request produced by [`ValtyClient::build_request`].
 */
export class ValtyOutboundRequest {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Encrypted `Envelope` bytes ready to send over the transport.
     */
    readonly packet: Uint8Array;
    /**
     * Assigned `request_id` for matching the eventual response.
     */
    readonly request_id: bigint;
}

/**
 * Low-level `ClientRotation` wrapper for handling `KeyRotatePropose` on a [`ValtyCipher`].
 */
export class ValtyRotation {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Creates a rotation handler bound to `connection_id` (16 bytes) using OS randomness.
     */
    constructor(connection_id: Uint8Array | number[]);
    /**
     * Opens an inbound packet on `cipher` and automatically answers `KeyRotatePropose` with `"rotate_accept"`.
     */
    open_or_rotate(cipher: ValtyCipher, packet: Uint8Array | number[], now_ms: number): ValtyInboundEvent;
    /**
     * Creates a deterministic rotation handler with an explicit 64-bit seed.
     */
    static with_seed(connection_id: Uint8Array | number[], seed: bigint): ValtyRotation;
}

/**
 * Return an endpoint from the same registry used to verify ServerHello.
 */
export function valty_dc_endpoint(id: number, transport: string): string;

/**
 * Protocol Layer version implemented by this build.
 */
export function valty_layer_version(): number;

/**
 * Maximum wire packet length in bytes.
 */
export function valty_max_packet_len(): number;

/**
 * Maximum frame payload length in bytes (1 MiB).
 */
export function valty_max_payload_len(): number;

/**
 * Validates an RPC method name against section 6.5.
 */
export function valty_validate_method_name(name: string): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_valtycipher_free: (a: number, b: number) => void;
    readonly __wbg_valtyclient_free: (a: number, b: number) => void;
    readonly __wbg_valtyhandshake_free: (a: number, b: number) => void;
    readonly __wbg_valtyhandshakesession_free: (a: number, b: number) => void;
    readonly __wbg_valtyinboundevent_free: (a: number, b: number) => void;
    readonly __wbg_valtyoutboundrequest_free: (a: number, b: number) => void;
    readonly __wbg_valtyrotation_free: (a: number, b: number) => void;
    readonly valty_dc_endpoint: (a: number, b: number, c: number) => [number, number, number, number];
    readonly valty_layer_version: () => number;
    readonly valty_max_packet_len: () => number;
    readonly valty_max_payload_len: () => number;
    readonly valty_validate_method_name: (a: number, b: number) => [number, number];
    readonly valtycipher_epoch: (a: number) => number;
    readonly valtycipher_open_frame: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly valtycipher_seal_rpc_request: (a: number, b: bigint, c: number, d: number, e: number, f: number) => [number, number, number, number];
    readonly valtyclient_authorize: (a: number) => [number, number];
    readonly valtyclient_build_request: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly valtyclient_close: (a: number) => void;
    readonly valtyclient_connection_id: (a: number) => [number, number];
    readonly valtyclient_epoch: (a: number) => number;
    readonly valtyclient_finish_handshake: (a: number, b: number, c: number, d: number) => [number, number];
    readonly valtyclient_new: (a: number, b: number, c: number) => [number, number, number];
    readonly valtyclient_next_deadline_ms: (a: number) => [number, number];
    readonly valtyclient_on_frame_started: (a: number, b: number) => [number, number];
    readonly valtyclient_open_packet: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly valtyclient_poll_timeout: (a: number, b: number) => [number, number, number, number];
    readonly valtyclient_reject_handshake: (a: number, b: number, c: number, d: number) => [number, number];
    readonly valtyclient_start_handshake: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number, number];
    readonly valtyclient_state: (a: number) => [number, number];
    readonly valtyclient_with_seed: (a: number, b: bigint, c: number, d: number) => [number, number, number];
    readonly valtyhandshake_client_hello_bytes: (a: number) => [number, number];
    readonly valtyhandshake_finish: (a: number, b: number, c: number) => [number, number, number];
    readonly valtyhandshake_reject: (a: number, b: number, c: number) => [number, number];
    readonly valtyhandshake_start: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => [number, number, number];
    readonly valtyhandshake_start_with_seed: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: bigint, m: number, n: number) => [number, number, number];
    readonly valtyhandshakesession_connection_id: (a: number) => [number, number];
    readonly valtyhandshakesession_into_cipher: (a: number) => [number, number, number];
    readonly valtyinboundevent_data: (a: number) => [number, number];
    readonly valtyinboundevent_error_code: (a: number) => number;
    readonly valtyinboundevent_is_ok: (a: number) => number;
    readonly valtyinboundevent_kind: (a: number) => [number, number];
    readonly valtyinboundevent_method: (a: number) => [number, number];
    readonly valtyinboundevent_request_id: (a: number) => [number, bigint];
    readonly valtyinboundevent_retry_after_ms: (a: number) => number;
    readonly valtyoutboundrequest_packet: (a: number) => [number, number];
    readonly valtyoutboundrequest_request_id: (a: number) => bigint;
    readonly valtyrotation_new: (a: number, b: number) => [number, number, number];
    readonly valtyrotation_open_or_rotate: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly valtyrotation_with_seed: (a: number, b: number, c: bigint) => [number, number, number];
    readonly typikon_abi_version: () => number;
    readonly typikon_free_bytes: (a: number, b: number, c: number) => void;
    readonly typikon_negotiate_layer: (a: number, b: number, c: number) => number;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
