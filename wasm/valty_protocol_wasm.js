/* @ts-self-types="./valty_protocol_wasm.d.ts" */

/**
 * Low-level `EnvelopeCipher` wrapper without connection state machine or request tracking.
 */
export class ValtyCipher {
    static __wrap(ptr) {
        const obj = Object.create(ValtyCipher.prototype);
        obj.__wbg_ptr = ptr;
        ValtyCipherFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ValtyCipherFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_valtycipher_free(ptr, 0);
    }
    /**
     * Current key epoch.
     * @returns {number}
     */
    get epoch() {
        const ret = wasm.valtycipher_epoch(this.__wbg_ptr);
        return ret;
    }
    /**
     * Decrypts an inbound packet without handling key rotation (`kind` may be `"response"`, `"push"`, or `"rotate_propose"`).
     * @param {Uint8Array | number[]} packet
     * @param {number} now_ms
     * @returns {ValtyInboundEvent}
     */
    open_frame(packet, now_ms) {
        const val2 = +now_ms;
        const ptr0 = passArray8ToWasm0(packet, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.valtycipher_open_frame(this.__wbg_ptr, ptr0, len0, val2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyInboundEvent.__wrap(ret[0]);
    }
    /**
     * Seals an `RpcFrame::Request` with caller-supplied `request_id`, `method`, and raw `data`.
     * @param {bigint} request_id
     * @param {string} method
     * @param {Uint8Array | number[]} data
     * @returns {Uint8Array}
     */
    seal_rpc_request(request_id, method, data) {
        const val3 = BigInt.asIntN(64, request_id);
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(method, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(data, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.valtycipher_seal_rpc_request(this.__wbg_ptr, val3, ptr0, len0, ptr1, len1);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v4 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v4;
    }
}
if (Symbol.dispose) ValtyCipher.prototype[Symbol.dispose] = ValtyCipher.prototype.free;

/**
 * Sans-IO Valty protocol client for WebAssembly / TypeScript.
 */
export class ValtyClient {
    static __wrap(ptr) {
        const obj = Object.create(ValtyClient.prototype);
        obj.__wbg_ptr = ptr;
        ValtyClientFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ValtyClientFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_valtyclient_free(ptr, 0);
    }
    /**
     * Transitions the connection from `Established` to `Authorized`.
     */
    authorize() {
        const ret = wasm.valtyclient_authorize(this.__wbg_ptr);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Builds and encrypts an RPC `Request` envelope.
     * @param {string} method
     * @param {Uint8Array | number[]} data
     * @param {number} now_ms
     * @returns {ValtyOutboundRequest}
     */
    build_request(method, data, now_ms) {
        const val3 = +now_ms;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(method, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray8ToWasm0(data, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.valtyclient_build_request(this.__wbg_ptr, ptr0, len0, ptr1, len1, val3);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyOutboundRequest.__wrap(ret[0]);
    }
    /**
     * Explicitly closes the connection and drops cryptographic state.
     */
    close() {
        wasm.valtyclient_close(this.__wbg_ptr);
    }
    /**
     * Assigned 16-byte `connection_id` after handshake completion.
     * @returns {Uint8Array | undefined}
     */
    connection_id() {
        const ret = wasm.valtyclient_connection_id(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Current key epoch after handshake completion.
     * @returns {number | undefined}
     */
    epoch() {
        const ret = wasm.valtyclient_epoch(this.__wbg_ptr);
        return ret === 0xFFFFFF ? undefined : ret;
    }
    /**
     * Verifies `ServerHello` against the selected DC key and
     * initializes the epoch-0 `EnvelopeCipher`.
     * @param {Uint8Array | number[]} server_hello_bytes
     * @param {number} now_ms
     */
    finish_handshake(server_hello_bytes, now_ms) {
        const val2 = +now_ms;
        const ptr0 = passArray8ToWasm0(server_hello_bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.valtyclient_finish_handshake(this.__wbg_ptr, ptr0, len0, val2);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Creates a new client using the browser's CSPRNG (`crypto.getRandomValues`).
     * @param {number} now_ms
     * @param {number | null} [dc]
     */
    constructor(now_ms, dc) {
        const ret = wasm.valtyclient_new(now_ms, !isLikeNone(dc), isLikeNone(dc) ? 0 : dc);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        ValtyClientFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Nearest timeout deadline in monotonic milliseconds, or `undefined` if closed.
     * @returns {number | undefined}
     */
    next_deadline_ms() {
        const ret = wasm.valtyclient_next_deadline_ms(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : ret[1];
    }
    /**
     * Marks the arrival of the first byte of a frame for the 60-second frame timeout.
     * @param {number} now_ms
     */
    on_frame_started(now_ms) {
        const ret = wasm.valtyclient_on_frame_started(this.__wbg_ptr, now_ms);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Opens an inbound `Envelope` packet, handling key rotation automatically.
     * @param {Uint8Array | number[]} packet
     * @param {number} now_ms
     * @returns {ValtyInboundEvent}
     */
    open_packet(packet, now_ms) {
        const val2 = +now_ms;
        const ptr0 = passArray8ToWasm0(packet, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.valtyclient_open_packet(this.__wbg_ptr, ptr0, len0, val2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyInboundEvent.__wrap(ret[0]);
    }
    /**
     * Polls timeouts at `now_ms`. Returns the close reason if a timeout expired.
     * @param {number} now_ms
     * @returns {string | undefined}
     */
    poll_timeout(now_ms) {
        const ret = wasm.valtyclient_poll_timeout(this.__wbg_ptr, now_ms);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Handles a `HandshakeError` packet, closes the connection, and returns the rejection code.
     * @param {Uint8Array | number[]} handshake_error_bytes
     * @param {number} now_ms
     * @returns {string}
     */
    reject_handshake(handshake_error_bytes, now_ms) {
        let deferred3_0;
        let deferred3_1;
        try {
            const val2 = +now_ms;
            const ptr0 = passArray8ToWasm0(handshake_error_bytes, wasm.__wbindgen_malloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.valtyclient_reject_handshake(this.__wbg_ptr, ptr0, len0, val2);
            deferred3_0 = ret[0];
            deferred3_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Starts the handshake and returns `ClientHello` wire bytes.
     * @param {number} app_id
     * @param {string} app_hash_base64url
     * @param {string} app_version
     * @param {string} device_model
     * @param {string} system_version
     * @param {string} lang_code
     * @param {number} now_ms
     * @returns {Uint8Array}
     */
    start_handshake(app_id, app_hash_base64url, app_version, device_model, system_version, lang_code, now_ms) {
        const val6 = +app_id;
        const val7 = +now_ms;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passStringToWasm0(app_hash_base64url, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(app_version, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(device_model, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(system_version, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(lang_code, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.valtyclient_start_handshake(this.__wbg_ptr, val6, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, val7);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v8 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v8;
    }
    /**
     * Current connection state name.
     * @returns {string}
     */
    state() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.valtyclient_state(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Creates a deterministic client seeded with `seed` (intended for tests).
     * @param {number} now_ms
     * @param {bigint} seed
     * @param {number | null} [dc]
     * @returns {ValtyClient}
     */
    static with_seed(now_ms, seed, dc) {
        const ret = wasm.valtyclient_with_seed(now_ms, seed, !isLikeNone(dc), isLikeNone(dc) ? 0 : dc);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyClient.__wrap(ret[0]);
    }
}
if (Symbol.dispose) ValtyClient.prototype[Symbol.dispose] = ValtyClient.prototype.free;

/**
 * Low-level `ClientHandshake` wrapper for manual connection lifecycle management.
 */
export class ValtyHandshake {
    static __wrap(ptr) {
        const obj = Object.create(ValtyHandshake.prototype);
        obj.__wbg_ptr = ptr;
        ValtyHandshakeFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ValtyHandshakeFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_valtyhandshake_free(ptr, 0);
    }
    /**
     * Returns the encoded `ClientHello` packet bytes.
     * @returns {Uint8Array}
     */
    client_hello_bytes() {
        const ret = wasm.valtyhandshake_client_hello_bytes(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Verifies `ServerHello` against the selected DC key and derives epoch-0 keys.
     * @param {Uint8Array | number[]} server_hello_bytes
     * @returns {ValtyHandshakeSession}
     */
    finish(server_hello_bytes) {
        let ptr, ptr0, len0;
        try {
            ptr = this.__destroy_into_raw();
            ptr0 = passArray8ToWasm0(server_hello_bytes, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            if (ptr) wasm.__wbg_valtyhandshake_free(ptr, 1);
            throw e;
        }
        const ret = wasm.valtyhandshake_finish(ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyHandshakeSession.__wrap(ret[0]);
    }
    /**
     * Parses a `HandshakeError` packet into a human-readable rejection reason.
     * @param {Uint8Array | number[]} handshake_error_bytes
     * @returns {string}
     */
    reject(handshake_error_bytes) {
        let deferred2_0;
        let deferred2_1;
        try {
            let ptr, ptr0, len0;
            try {
                ptr = this.__destroy_into_raw();
                ptr0 = passArray8ToWasm0(handshake_error_bytes, wasm.__wbindgen_malloc);
                len0 = WASM_VECTOR_LEN;
            } catch (e) {
                if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
                if (ptr) wasm.__wbg_valtyhandshake_free(ptr, 1);
                throw e;
            }
            const ret = wasm.valtyhandshake_reject(ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Starts a client handshake using OS randomness and returns `ValtyHandshake`.
     * @param {number} app_id
     * @param {string} app_hash_b64
     * @param {string} app_version
     * @param {string} device_model
     * @param {string} system_version
     * @param {string} lang_code
     * @param {number | null} [dc]
     * @returns {ValtyHandshake}
     */
    static start(app_id, app_hash_b64, app_version, device_model, system_version, lang_code, dc) {
        const val6 = +app_id;
        const val7 = +(isLikeNone(dc) ? 0 : dc);
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passStringToWasm0(app_hash_b64, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(app_version, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(device_model, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(system_version, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(lang_code, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.valtyhandshake_start(val6, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, !isLikeNone(dc), val7);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyHandshake.__wrap(ret[0]);
    }
    /**
     * Starts a deterministic client handshake using an explicit 64-bit seed.
     * @param {number} app_id
     * @param {string} app_hash_b64
     * @param {string} app_version
     * @param {string} device_model
     * @param {string} system_version
     * @param {string} lang_code
     * @param {bigint} seed
     * @param {number | null} [dc]
     * @returns {ValtyHandshake}
     */
    static start_with_seed(app_id, app_hash_b64, app_version, device_model, system_version, lang_code, seed, dc) {
        const val6 = +app_id;
        const val7 = BigInt.asIntN(64, seed);
        const val8 = +(isLikeNone(dc) ? 0 : dc);
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4;
        try {
            ptr0 = passStringToWasm0(app_hash_b64, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(app_version, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(device_model, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passStringToWasm0(system_version, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len3 = WASM_VECTOR_LEN;
            ptr4 = passStringToWasm0(lang_code, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len4 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr4) { wasm.__wbindgen_free(ptr4, len4 * 1, 1); }
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.valtyhandshake_start_with_seed(val6, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, val7, !isLikeNone(dc), val8);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyHandshake.__wrap(ret[0]);
    }
}
if (Symbol.dispose) ValtyHandshake.prototype[Symbol.dispose] = ValtyHandshake.prototype.free;

/**
 * Output of a completed low-level [`ValtyHandshake::finish`].
 */
export class ValtyHandshakeSession {
    static __wrap(ptr) {
        const obj = Object.create(ValtyHandshakeSession.prototype);
        obj.__wbg_ptr = ptr;
        ValtyHandshakeSessionFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ValtyHandshakeSessionFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_valtyhandshakesession_free(ptr, 0);
    }
    /**
     * 16-byte connection identifier assigned by the server.
     * @returns {Uint8Array}
     */
    get connection_id() {
        const ret = wasm.valtyhandshakesession_connection_id(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Extracts the low-level [`ValtyCipher`] for encrypting/decrypting frames.
     * @returns {ValtyCipher}
     */
    into_cipher() {
        const ret = wasm.valtyhandshakesession_into_cipher(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyCipher.__wrap(ret[0]);
    }
}
if (Symbol.dispose) ValtyHandshakeSession.prototype[Symbol.dispose] = ValtyHandshakeSession.prototype.free;

/**
 * Decoded inbound event produced by [`ValtyClient::open_packet`].
 */
export class ValtyInboundEvent {
    static __wrap(ptr) {
        const obj = Object.create(ValtyInboundEvent.prototype);
        obj.__wbg_ptr = ptr;
        ValtyInboundEventFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ValtyInboundEventFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_valtyinboundevent_free(ptr, 0);
    }
    /**
     * Payload bytes: response `data`, push `data`, error `details`, or `KeyRotateAccept` packet.
     * @returns {Uint8Array}
     */
    get data() {
        const ret = wasm.valtyinboundevent_data(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Numeric RPC error code when `is_ok` is `false`.
     * @returns {number | undefined}
     */
    get error_code() {
        const ret = wasm.valtyinboundevent_error_code(this.__wbg_ptr);
        return ret === Number.MAX_SAFE_INTEGER ? undefined : ret;
    }
    /**
     * `true` for `RpcResult::Ok`, `"push"`, and `"rotate_accept"`; `false` for `RpcResult::Err`.
     * @returns {boolean}
     */
    get is_ok() {
        const ret = wasm.valtyinboundevent_is_ok(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Event kind: `"response"`, `"push"`, or `"rotate_accept"`.
     * @returns {string}
     */
    get kind() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.valtyinboundevent_kind(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * RPC method name for `"response"` and `"push"` events.
     * @returns {string | undefined}
     */
    get method() {
        const ret = wasm.valtyinboundevent_method(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Request identifier for `"response"` events.
     * @returns {bigint | undefined}
     */
    get request_id() {
        const ret = wasm.valtyinboundevent_request_id(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : BigInt.asUintN(64, ret[1]);
    }
    /**
     * Retry delay in milliseconds for `RateLimited` errors.
     * @returns {number}
     */
    get retry_after_ms() {
        const ret = wasm.valtyinboundevent_retry_after_ms(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) ValtyInboundEvent.prototype[Symbol.dispose] = ValtyInboundEvent.prototype.free;

/**
 * Outbound encrypted RPC request produced by [`ValtyClient::build_request`].
 */
export class ValtyOutboundRequest {
    static __wrap(ptr) {
        const obj = Object.create(ValtyOutboundRequest.prototype);
        obj.__wbg_ptr = ptr;
        ValtyOutboundRequestFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ValtyOutboundRequestFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_valtyoutboundrequest_free(ptr, 0);
    }
    /**
     * Encrypted `Envelope` bytes ready to send over the transport.
     * @returns {Uint8Array}
     */
    get packet() {
        const ret = wasm.valtyoutboundrequest_packet(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Assigned `request_id` for matching the eventual response.
     * @returns {bigint}
     */
    get request_id() {
        const ret = wasm.valtyoutboundrequest_request_id(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
}
if (Symbol.dispose) ValtyOutboundRequest.prototype[Symbol.dispose] = ValtyOutboundRequest.prototype.free;

/**
 * Low-level `ClientRotation` wrapper for handling `KeyRotatePropose` on a [`ValtyCipher`].
 */
export class ValtyRotation {
    static __wrap(ptr) {
        const obj = Object.create(ValtyRotation.prototype);
        obj.__wbg_ptr = ptr;
        ValtyRotationFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ValtyRotationFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_valtyrotation_free(ptr, 0);
    }
    /**
     * Creates a rotation handler bound to `connection_id` (16 bytes) using OS randomness.
     * @param {Uint8Array | number[]} connection_id
     */
    constructor(connection_id) {
        const ptr0 = passArray8ToWasm0(connection_id, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.valtyrotation_new(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        ValtyRotationFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Opens an inbound packet on `cipher` and automatically answers `KeyRotatePropose` with `"rotate_accept"`.
     * @param {ValtyCipher} cipher
     * @param {Uint8Array | number[]} packet
     * @param {number} now_ms
     * @returns {ValtyInboundEvent}
     */
    open_or_rotate(cipher, packet, now_ms) {
        _assertClass(cipher, ValtyCipher);
        const val2 = +now_ms;
        const ptr0 = passArray8ToWasm0(packet, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.valtyrotation_open_or_rotate(this.__wbg_ptr, cipher.__wbg_ptr, ptr0, len0, val2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyInboundEvent.__wrap(ret[0]);
    }
    /**
     * Creates a deterministic rotation handler with an explicit 64-bit seed.
     * @param {Uint8Array | number[]} connection_id
     * @param {bigint} seed
     * @returns {ValtyRotation}
     */
    static with_seed(connection_id, seed) {
        const val2 = BigInt.asIntN(64, seed);
        const ptr0 = passArray8ToWasm0(connection_id, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.valtyrotation_with_seed(ptr0, len0, val2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ValtyRotation.__wrap(ret[0]);
    }
}
if (Symbol.dispose) ValtyRotation.prototype[Symbol.dispose] = ValtyRotation.prototype.free;

/**
 * Return an endpoint from the same registry used to verify ServerHello.
 * @param {number} id
 * @param {string} transport
 * @returns {string}
 */
export function valty_dc_endpoint(id, transport) {
    let deferred4_0;
    let deferred4_1;
    try {
        const val2 = +id;
        const ptr0 = passStringToWasm0(transport, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.valty_dc_endpoint(val2, ptr0, len0);
        var ptr3 = ret[0];
        var len3 = ret[1];
        if (ret[3]) {
            ptr3 = 0; len3 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred4_0 = ptr3;
        deferred4_1 = len3;
        return getStringFromWasm0(ptr3, len3);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

/**
 * Protocol Layer version implemented by this build.
 * @returns {number}
 */
export function valty_layer_version() {
    const ret = wasm.valty_layer_version();
    return ret;
}

/**
 * Maximum wire packet length in bytes.
 * @returns {number}
 */
export function valty_max_packet_len() {
    const ret = wasm.valty_max_packet_len();
    return ret >>> 0;
}

/**
 * Maximum frame payload length in bytes (1 MiB).
 * @returns {number}
 */
export function valty_max_payload_len() {
    const ret = wasm.valty_max_payload_len();
    return ret >>> 0;
}

/**
 * Validates an RPC method name against section 6.5.
 * @param {string} name
 */
export function valty_validate_method_name(name) {
    const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.valty_validate_method_name(ptr0, len0);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_is_function_741ff2bb612836f5: function(arg0) {
            const ret = typeof(arg0) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_object_8b968c3ab8e96595: function(arg0) {
            const val = arg0;
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_string_fc456fee5d3317de: function(arg0) {
            const ret = typeof(arg0) === 'string';
            return ret;
        },
        __wbg___wbindgen_is_undefined_be5b34249ff1fc15: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_call_a410eb4b59ed5965: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = arg0.call(arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_crypto_23f565a907d30078: function(arg0) {
            const ret = arg0.crypto;
            return ret;
        },
        __wbg_getRandomValues_d2908e0b99612b91: function() { return handleError(function (arg0, arg1) {
            arg0.getRandomValues(arg1);
        }, arguments); },
        __wbg_length_186163212ffe79c3: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_msCrypto_d5f06fad6bf1409b: function(arg0) {
            const ret = arg0.msCrypto;
            return ret;
        },
        __wbg_new_with_length_01b143a7e5dd5a3e: function(arg0) {
            const ret = new Uint8Array(arg0 >>> 0);
            return ret;
        },
        __wbg_node_86166ff8ce1f2002: function(arg0) {
            const ret = arg0.node;
            return ret;
        },
        __wbg_now_e7c6795a7f81e10f: function(arg0) {
            const ret = arg0.now();
            return ret;
        },
        __wbg_performance_7e4e4494fdc9d07a: function(arg0) {
            const ret = arg0.performance;
            return ret;
        },
        __wbg_process_91f425a63f58e399: function(arg0) {
            const ret = arg0.process;
            return ret;
        },
        __wbg_prototypesetcall_13162965d1fe7aa3: function(arg0, arg1, arg2) {
            Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), arg2);
        },
        __wbg_randomFillSync_34b023059e3363de: function() { return handleError(function (arg0, arg1) {
            arg0.randomFillSync(arg1);
        }, arguments); },
        __wbg_require_9a7d8cc2e1d275c0: function() { return handleError(function () {
            const ret = module.require;
            return ret;
        }, arguments); },
        __wbg_static_accessor_GLOBAL_THIS_003ee833af9699fc: function() {
            const ret = typeof globalThis === 'undefined' ? undefined : globalThis;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_GLOBAL_e4293fb22cbe77da: function() {
            const ret = typeof global === 'undefined' ? undefined : global;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_SELF_53bb20457401453d: function() {
            const ret = typeof self === 'undefined' ? undefined : self;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_static_accessor_WINDOW_b5e0810bfecb7feb: function() {
            const ret = typeof window === 'undefined' ? undefined : window;
            return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
        },
        __wbg_subarray_58f388a9247ac0bb: function(arg0, arg1, arg2) {
            const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
            return ret;
        },
        __wbg_versions_6e128a981b0df859: function(arg0) {
            const ret = arg0.versions;
            return ret;
        },
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(U8)) -> NamedExternref("Uint8Array")`.
            const ret = getArrayU8FromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_generic_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./valty_protocol_wasm_bg.js": import0,
    };
}

const ValtyCipherFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_valtycipher_free(ptr, 1));
const ValtyClientFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_valtyclient_free(ptr, 1));
const ValtyHandshakeFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_valtyhandshake_free(ptr, 1));
const ValtyHandshakeSessionFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_valtyhandshakesession_free(ptr, 1));
const ValtyInboundEventFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_valtyinboundevent_free(ptr, 1));
const ValtyOutboundRequestFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_valtyoutboundrequest_free(ptr, 1));
const ValtyRotationFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_valtyrotation_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function _assertClass(instance, klass) {
    if (!(instance instanceof klass)) {
        throw new Error(`expected instance of ${klass.name}`);
    }
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('valty_protocol_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
