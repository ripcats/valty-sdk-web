// Generated from layer-3.typ (generated bindings)
// SHA256 965fd57373af81ee9cbe1a9d3ac2e48c46be5f33ff2b345b522b7e245938b1b0
export enum ErrorCode {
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
  StorageUnavailable = 22,
}

export interface SystemPingRequest {
  data: Uint8Array;
}

export interface SystemPingResponse {
  data: Uint8Array;
  server_ts: bigint;
}

export enum AccountKind {
  Service = 0,
  User = 1,
}

export enum AccountStatus {
  Available = 0,
  Frozen = 1,
  Deleted = 2,
}

export enum AccountWarning {
  Scam = 0,
  Fake = 1,
}

export interface User {
  user_id: number;
  kind: AccountKind;
  status: AccountStatus;
  verified?: boolean | undefined;
  warning?: AccountWarning | undefined;
  first_name: string;
  last_name?: string | undefined;
  phone?: string | undefined;
  avatar?: File | undefined;
}

export interface UserGetRequest {
  user_id: number;
}

export interface UserUpdateMeRequest {
  first_name: string;
  last_name?: string | undefined;
}

export interface UserSetAvatarRequest {
  file_id: Uint8Array;
}

export interface UserResolvePhoneRequest {
  phone: string;
}

export enum PrivacyVisibility {
  Nobody = 0,
  Everybody = 1,
}

export interface PrivacySettings {
  phone: PrivacyVisibility;
  discover_by_phone: PrivacyVisibility;
}

export type PrivacyChange =
  | { kind: "Phone"; value: PrivacyVisibility }
  | { kind: "DiscoverByPhone"; value: PrivacyVisibility };

export interface AccountSetPrivacyRequest {
  changes: Array<PrivacyChange>;
}

export interface AccountGetSessionTTLResponse {
  days: number;
  options: Array<number>;
}

export interface AccountSetSessionTTLRequest {
  days: number;
}

export interface SessionApp {
  id: number;
  name: string;
  version: string;
}

export interface Device {
  model: string;
  system: string;
  language: string;
}

export interface Session {
  id: Uint8Array;
  created_at: bigint;
  last_seen: bigint;
  current: boolean;
  app: SessionApp;
  device: Device;
  location?: string | undefined;
}

export interface SessionsListResponse {
  revision: bigint;
  sessions: Array<Session>;
}

export interface SessionsRevokeRequest {
  session_id: Uint8Array;
}

export interface SessionsRevokeAllRequest {
  keep_current: boolean;
}

export interface AuthSession {
  user_id: number;
  session_id: Uint8Array;
  sealed_session: Uint8Array;
}

export interface AuthSendCodeRequest {
  phone: string;
}

export interface AuthSendCodeResponse {
  code_handle: Uint8Array;
}

export interface AuthVerifyCodeRequest {
  code_handle: Uint8Array;
  code: string;
}

export interface AuthSignUpRequiredDetails {
  signup_handle: Uint8Array;
}

export type AuthVerifyCodeResult =
  | { kind: "Success"; session: AuthSession }
  | { kind: "SignupRequired"; details: AuthSignUpRequiredDetails };

export interface AuthSignUpRequest {
  signup_handle: Uint8Array;
  first_name: string;
  last_name?: string | undefined;
}

export interface AuthLoginHandle {
  login_handle: Uint8Array;
  expires_at: bigint;
}

export interface AuthPreviewLoginHandleRequest {
  login_handle: Uint8Array;
}

export interface AuthLoginHandlePreview {
  app: SessionApp;
  device: Device;
  location?: string | undefined;
}

export interface AuthAcceptLoginHandleRequest {
  login_handle: Uint8Array;
}

export interface SessionResumeRequest {
  sealed_session: Uint8Array;
}

export enum SessionResumeResult {
  Resumed = 1,
  SessionNotFound = 2,
}

export interface File {
  file_id: Uint8Array;
  access_handle: Uint8Array;
  size: bigint;
}

export interface Upload {
  upload_handle: Uint8Array;
  part_size: number;
  expires_at: bigint;
  uploaded_parts: Array<number>;
}

export interface StorageGetConfigResponse {
  max_file_size: bigint;
  part_size: number;
  max_download_size: number;
  max_uploads: number;
  max_parallel_parts: number;
}

export interface StorageCreateUploadRequest {
  size: bigint;
}

export interface StorageGetUploadRequest {
  upload_handle: Uint8Array;
}

export interface StorageUploadPartRequest {
  upload_handle: Uint8Array;
  part: number;
  data: Uint8Array;
}

export interface StorageCompleteUploadRequest {
  upload_handle: Uint8Array;
}

export interface StorageCancelUploadRequest {
  upload_handle: Uint8Array;
}

export interface StorageGetFileRequest {
  file_id: Uint8Array;
  access_handle: Uint8Array;
  offset: bigint;
  limit: number;
}

export interface StorageGetFileResponse {
  data: Uint8Array;
}

export interface SyncState {
  revision: bigint;
}

export type Event =
  | { kind: "PrivacyUpdated"; settings: PrivacySettings }
  | { kind: "ProfileUpdated"; user: User }
  | { kind: "SessionCreated"; session: Session }
  | { kind: "SessionUpdated"; session: Session }
  | { kind: "SessionRemoved"; id: Uint8Array };

export interface Update {
  revision: bigint;
  timestamp: bigint;
  event: Event;
}

export interface SyncGetDifferenceRequest {
  revision: bigint;
}

export type SyncDifference =
  | { kind: "Current" }
  | { kind: "Changes"; updates: Array<Update>; has_more: boolean }
  | { kind: "Reset" };
