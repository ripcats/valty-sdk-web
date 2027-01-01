#[version(19)]

#[cid(2de5ee7f92e64fcc)]
struct AuthSendCodeRequest {
    phone: String
}

#[cid(667d650ea82cc239)]
struct AuthCodeSent {
    code_handle: bytes[32]
}

#[cid(95b2ff93f7819bda)]
struct AuthVerifyCodeRequest {
    code_handle: bytes[32],
    code: String
}

#[cid(beefe0926f1dfbcd)]
struct SignupRequiredDetails {
    signup_handle: bytes[32]
}

enum AuthVerifyResult {
    #[cid(968a2fb9d07108e7)] Success { session: AuthSession },
    #[cid(c865e0ded7695cc0)] SignupRequired { details: SignupRequiredDetails }
}

#[cid(cacbac4967191896)]
struct AuthSignUpRequest {
    signup_handle: bytes[32],
    first_name: String,
    last_name: Optional<String>
}

#[cid(f25cb934affaa48d)]
struct AuthSession {
    user_id: u32,
    session_id: bytes[16],
    sealed_session: Vec<u8> #[exact_len(49)]
}

#[cid(b59b1454c70a5736)]
struct AuthLoginHandle {
    login_handle: bytes[32],
    expires_at: u64
}

#[cid(a497e568796f8e48)]
struct AuthPreviewLoginHandleRequest {
    login_handle: bytes[32]
}

#[cid(36ef736b913c87b5)]
struct AuthAcceptLoginHandleRequest {
    login_handle: bytes[32]
}

#[cid(49e679720428d562)]
struct AuthLoginHandlePreview {
    app: SessionApp,
    device: Device,
    location: Optional<String>
}

enum AccountKind {
    User = 0,
    Bot = 1,
    Service = 2
}

enum AccountStatus {
    Available = 0,
    Frozen = 1,
    Deleted = 2
}

enum AccountWarning {
    Scam = 0,
    Fake = 1
}

#[cid(5bb44d2e62b4362c)]
struct User {
    user_id: u32,
    kind: AccountKind,
    status: AccountStatus,
    verified: Optional<bool>,
    warning: Optional<AccountWarning>,
    first_name: String,
    last_name: Optional<String>,
    phone: Optional<String>
}

#[cid(621171aeb72177c0)]
struct UserGetRequest {
    user_id: u32
}

#[cid(1567086af76e495d)]
struct UserResolvePhoneRequest {
    phone: String
}

enum PrivacyVisibility {
    Nobody = 0,
    Everybody = 1
}

#[cid(582c8e02459841e3)]
struct PrivacySettings {
    phone: PrivacyVisibility,
    discover_by_phone: PrivacyVisibility
}

#[cid(b8c9cb884aac177f)]
struct UserUpdateMeRequest {
    first_name: String,
    last_name: Optional<String>
}

#[cid(a05d385d17147d52)]
struct SystemPingRequest {
    data: Vec<u8>
}

#[cid(720f7de23ec0ca59)]
struct SystemPingResponse {
    data: Vec<u8>,
    server_ts: u64
}

#[cid(eda9dfb848deabf5)]
struct SessionResumeRequest {
    sealed_session: Vec<u8> #[exact_len(49)]
}

enum SessionResumeResult {
    Resumed = 1,
    SessionNotFound = 2
}

#[cid(7d68e33213284ba1)]
struct SessionApp {
    id: u32,
    name: String,
    version: String
}

#[cid(8a6612b913bb9aab)]
struct Device {
    model: String,
    system: String,
    language: String
}

#[cid(de29b871ad14b2ba)]
struct SessionRecord {
    id: bytes[16],
    created_at: u64,
    last_seen: u64,
    current: bool,
    app: SessionApp,
    device: Device,
    location: Optional<String>
}

#[cid(c7330d4269faa56d)]
struct SessionsListResponse {
    revision: u64,
    sessions: Vec<SessionRecord>
}

#[cid(ab6f19c3f98b1a62)]
struct SessionsRevokeRequest {
    session_id: bytes[16]
}

#[cid(41682a5993beb894)]
struct SessionsRevokeAllRequest {
    keep_current: bool
}

enum ErrorCode {
    Unknown = 0,
    BadRequest = 1,
    Unauthorized = 2,
    SessionRevoked = 3,
    RateLimited = 4,
    SignupNotAllowed = 5,
    InternalError = 6,
    CodeExpired = 7,
    SessionTooNew = 8,
    UserNotFound = 9,
    LoginHandleInvalid = 10,
    SessionTooFresh = 11,
    Forbidden = 12,
    CodeInvalid = 13,
    CodeHandleInvalid = 14
}

#[cid(cf014f1456f9da22)]
struct SyncState {
    revision: u64
}

#[cid(8a8a9eae11ee217c)]
struct SyncGetDifferenceRequest {
    revision: u64
}

enum Event {
    #[cid(bfd15a06ba9678ae)] PrivacyUpdated { settings: PrivacySettings },
    #[cid(5e431c452836b22e)] ProfileUpdated { user: User },
    #[cid(a7adb545d9a5d59f)] SessionCreated { session: SessionRecord },
    #[cid(61acb725a5b2ffae)] SessionUpdated { session: SessionRecord },
    #[cid(74fed829c75c93d8)] SessionRemoved { id: bytes[16] }
}

#[cid(2290e006ac1ec0fc)]
struct Update {
    revision: u64,
    timestamp: u64,
    event: Event
}

enum SyncDifference {
    #[cid(e3c27569e3bc031b)] Current {  },
    #[cid(eeed52659bed84f6)] Changes { updates: Vec<Update>, has_more: bool },
    #[cid(d11b1c84489480c4)] Reset {  }
}

#[cid(a3d61b53c1246d2a)]
struct AccountSessionTTL {
    days: u32
}

#[cid(7dc9849f7aae0676)]
struct AccountSessionTTLResponse {
    days: u32,
    options: Vec<u32>
}

enum PrivacyChange {
    #[cid(c1dfb04e63785e5e)] Phone { value: PrivacyVisibility },
    #[cid(93d96ea185f7e7f1)] DiscoverByPhone { value: PrivacyVisibility }
}

#[cid(656ed0243b8e3414)]
struct AccountSetPrivacyRequest {
    changes: Vec<PrivacyChange>
}

functions {
    system.ping: SystemPingRequest -> SystemPingResponse;
    auth.confirmLogin: Empty -> Empty;
    auth.createLoginHandle: Empty -> AuthLoginHandle;
    auth.previewLoginHandle: AuthPreviewLoginHandleRequest -> AuthLoginHandlePreview;
    auth.acceptLoginHandle: AuthAcceptLoginHandleRequest -> Empty;
    auth.sendCode: AuthSendCodeRequest -> AuthCodeSent;
    auth.verifyCode: AuthVerifyCodeRequest -> AuthVerifyResult;
    auth.signUp: AuthSignUpRequest -> AuthSession;
    session.resume: SessionResumeRequest -> SessionResumeResult;
    sync.getState: Empty -> SyncState;
    sync.getDifference: SyncGetDifferenceRequest -> SyncDifference;
    sessions.list: Empty -> SessionsListResponse;
    sessions.revoke: SessionsRevokeRequest -> Empty;
    sessions.revokeAll: SessionsRevokeAllRequest -> Empty;
    user.getMe: Empty -> User;
    user.resolvePhone: UserResolvePhoneRequest -> User;
    user.get: UserGetRequest -> User;
    user.updateMe: UserUpdateMeRequest -> User;
    account.getPrivacy: Empty -> PrivacySettings;
    account.setPrivacy: AccountSetPrivacyRequest -> Empty;
    account.getSessionTTL: Empty -> AccountSessionTTLResponse;
    account.setSessionTTL: AccountSessionTTL -> Empty
}
