#[version(3)]

// Common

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
    CodeHandleInvalid = 14,
    FileTooLarge = 15,
    FileHandleInvalid = 16,
    UploadHandleInvalid = 17,
    UploadPartConflict = 18,
    UploadIncomplete = 19,
    UploadLimitReached = 20,
    StorageQuotaExceeded = 21,
    StorageUnavailable = 22
}

// System

#[cid(a05d385d17147d52)]
struct SystemPingRequest {
    data: Vec<u8>
}

#[cid(720f7de23ec0ca59)]
struct SystemPingResponse {
    data: Vec<u8>,
    server_ts: u64
}

// User

enum AccountKind {
    Service = 0,
    User = 1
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

#[cid(e184b9ddef8f836f)]
struct User {
    user_id: u32,
    kind: AccountKind,
    status: AccountStatus,
    verified: Optional<bool>,
    warning: Optional<AccountWarning>,
    first_name: String,
    last_name: Optional<String>,
    phone: Optional<String>,
    avatar: Optional<File>
}

#[cid(621171aeb72177c0)]
struct UserGetRequest {
    user_id: u32
}

#[cid(b8c9cb884aac177f)]
struct UserUpdateMeRequest {
    first_name: String,
    last_name: Optional<String>
}

#[cid(cd843fa717d33c4f)]
struct UserSetAvatarRequest {
    file_id: bytes[16]
}

#[cid(1567086af76e495d)]
struct UserResolvePhoneRequest {
    phone: String
}

// Account

enum PrivacyVisibility {
    Nobody = 0,
    Everybody = 1
}

#[cid(582c8e02459841e3)]
struct PrivacySettings {
    phone: PrivacyVisibility,
    discover_by_phone: PrivacyVisibility
}

enum PrivacyChange {
    #[cid(c1dfb04e63785e5e)] Phone { value: PrivacyVisibility },
    #[cid(93d96ea185f7e7f1)] DiscoverByPhone { value: PrivacyVisibility }
}

#[cid(656ed0243b8e3414)]
struct AccountSetPrivacyRequest {
    changes: Vec<PrivacyChange>
}

#[cid(03bd9fc8695364cc)]
struct AccountGetSessionTTLResponse {
    days: u32,
    options: Vec<u32>
}

#[cid(0003a8aae81025e1)]
struct AccountSetSessionTTLRequest {
    days: u32
}

// Sessions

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

#[cid(f8aaf032b80fb2d5)]
struct Session {
    id: bytes[16],
    created_at: u64,
    last_seen: u64,
    current: bool,
    app: SessionApp,
    device: Device,
    location: Optional<String>
}

#[cid(c3a7da960bfcaad4)]
struct SessionsListResponse {
    revision: u64,
    sessions: Vec<Session>
}

#[cid(ab6f19c3f98b1a62)]
struct SessionsRevokeRequest {
    session_id: bytes[16]
}

#[cid(41682a5993beb894)]
struct SessionsRevokeAllRequest {
    keep_current: bool
}

// Auth

#[cid(f25cb934affaa48d)]
struct AuthSession {
    user_id: u32,
    session_id: bytes[16],
    sealed_session: Vec<u8> #[exact_len(49)]
}

#[cid(2de5ee7f92e64fcc)]
struct AuthSendCodeRequest {
    phone: String
}

#[cid(2ae32f7093033d65)]
struct AuthSendCodeResponse {
    code_handle: bytes[32]
}

#[cid(95b2ff93f7819bda)]
struct AuthVerifyCodeRequest {
    code_handle: bytes[32],
    code: String
}

#[cid(9f2f91e8c6bb24ca)]
struct AuthSignUpRequiredDetails {
    signup_handle: bytes[32]
}

enum AuthVerifyCodeResult {
    #[cid(3a636ac4ba3bba5f)] Success { session: AuthSession },
    #[cid(a96ea0b9c186bb7b)] SignupRequired { details: AuthSignUpRequiredDetails }
}

#[cid(cacbac4967191896)]
struct AuthSignUpRequest {
    signup_handle: bytes[32],
    first_name: String,
    last_name: Optional<String>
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

#[cid(49e679720428d562)]
struct AuthLoginHandlePreview {
    app: SessionApp,
    device: Device,
    location: Optional<String>
}

#[cid(36ef736b913c87b5)]
struct AuthAcceptLoginHandleRequest {
    login_handle: bytes[32]
}

// Session

#[cid(eda9dfb848deabf5)]
struct SessionResumeRequest {
    sealed_session: Vec<u8> #[exact_len(49)]
}

enum SessionResumeResult {
    Resumed = 1,
    SessionNotFound = 2
}

// Storage

#[cid(c9d8d37ab6ed5fcd)]
struct File {
    file_id: bytes[16],
    access_handle: bytes[32],
    size: u64
}

#[cid(51098830dd289961)]
struct Upload {
    upload_handle: bytes[32],
    part_size: u32,
    expires_at: u64,
    uploaded_parts: Vec<u32>
}

#[cid(6ff53c060be2c164)]
struct StorageGetConfigResponse {
    max_file_size: u64,
    part_size: u32,
    max_download_size: u32,
    max_uploads: u32,
    max_parallel_parts: u32
}

#[cid(cbdd83c81e6bb8b5)]
struct StorageCreateUploadRequest {
    size: u64
}

#[cid(231f09e58cd37234)]
struct StorageGetUploadRequest {
    upload_handle: bytes[32]
}

#[cid(14064b00703adca4)]
struct StorageUploadPartRequest {
    upload_handle: bytes[32],
    part: u32,
    data: Vec<u8>
}

#[cid(cddedffdb8855365)]
struct StorageCompleteUploadRequest {
    upload_handle: bytes[32]
}

#[cid(bb84a830ec89577b)]
struct StorageCancelUploadRequest {
    upload_handle: bytes[32]
}

#[cid(9bc7159d208f9172)]
struct StorageGetFileRequest {
    file_id: bytes[16],
    access_handle: bytes[32],
    offset: u64,
    limit: u32
}

#[cid(21668ad407644537)]
struct StorageGetFileResponse {
    data: Vec<u8>
}

// Sync

#[cid(cf014f1456f9da22)]
struct SyncState {
    revision: u64
}

enum Event {
    #[cid(bfd15a06ba9678ae)] PrivacyUpdated { settings: PrivacySettings },
    #[cid(5e431c452836b22e)] ProfileUpdated { user: User },
    #[cid(305e3955e6be65d1)] SessionCreated { session: Session },
    #[cid(0d3dc3e88d0f0121)] SessionUpdated { session: Session },
    #[cid(74fed829c75c93d8)] SessionRemoved { id: bytes[16] }
}

#[cid(2290e006ac1ec0fc)]
struct Update {
    revision: u64,
    timestamp: u64,
    event: Event
}

#[cid(8a8a9eae11ee217c)]
struct SyncGetDifferenceRequest {
    revision: u64
}

enum SyncDifference {
    #[cid(e3c27569e3bc031b)] Current {  },
    #[cid(eeed52659bed84f6)] Changes { updates: Vec<Update>, has_more: bool },
    #[cid(d11b1c84489480c4)] Reset {  }
}

// Functions

functions {
    system.ping: SystemPingRequest -> SystemPingResponse;

    auth.sendCode: AuthSendCodeRequest -> AuthSendCodeResponse;
    auth.verifyCode: AuthVerifyCodeRequest -> AuthVerifyCodeResult;
    auth.signUp: AuthSignUpRequest -> AuthSession;

    auth.createLoginHandle: Empty -> AuthLoginHandle;
    auth.previewLoginHandle: AuthPreviewLoginHandleRequest -> AuthLoginHandlePreview;
    auth.acceptLoginHandle: AuthAcceptLoginHandleRequest -> Empty;
    auth.confirmLogin: Empty -> Empty;

    session.resume: SessionResumeRequest -> SessionResumeResult;

    user.getMe: Empty -> User;
    user.updateMe: UserUpdateMeRequest -> User;
    user.setAvatar: UserSetAvatarRequest -> File;
    user.deleteAvatar: Empty -> Empty;
    user.get: UserGetRequest -> User;
    user.resolvePhone: UserResolvePhoneRequest -> User;

    account.getPrivacy: Empty -> PrivacySettings;
    account.setPrivacy: AccountSetPrivacyRequest -> Empty;
    account.getSessionTTL: Empty -> AccountGetSessionTTLResponse;
    account.setSessionTTL: AccountSetSessionTTLRequest -> Empty;

    sessions.list: Empty -> SessionsListResponse;
    sessions.revoke: SessionsRevokeRequest -> Empty;
    sessions.revokeAll: SessionsRevokeAllRequest -> Empty;

    storage.getConfig: Empty -> StorageGetConfigResponse;
    storage.createUpload: StorageCreateUploadRequest -> Upload;
    storage.getUpload: StorageGetUploadRequest -> Upload;
    storage.uploadPart: StorageUploadPartRequest -> Empty;
    storage.completeUpload: StorageCompleteUploadRequest -> File;
    storage.cancelUpload: StorageCancelUploadRequest -> Empty;
    storage.getFile: StorageGetFileRequest -> StorageGetFileResponse;

    sync.getState: Empty -> SyncState;
    sync.getDifference: SyncGetDifferenceRequest -> SyncDifference
}
