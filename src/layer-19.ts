// Generated from layer-19.typ by valty-web-sdk/scripts/generate.mjs
// SHA256 62370d9c690c09086e892b5223ed3866387da0df0ba7df245a34e14e0723e65e
export interface AuthSendCodeRequest {
  phone: string;
}

export interface AuthCodeSent {
  code_handle: Uint8Array;
}

export interface AuthVerifyCodeRequest {
  code_handle: Uint8Array;
  code: string;
}

export interface SignupRequiredDetails {
  signup_handle: Uint8Array;
}

export type AuthVerifyResult =
  | { kind: "Success"; session: AuthSession }
  | { kind: "SignupRequired"; details: SignupRequiredDetails };

export interface AuthSignUpRequest {
  signup_handle: Uint8Array;
  first_name: string;
  last_name?: string | undefined;
}

export interface AuthSession {
  user_id: number;
  session_id: Uint8Array;
  sealed_session: Uint8Array;
}

export interface AuthLoginHandle {
  login_handle: Uint8Array;
  expires_at: bigint;
}

export interface AuthPreviewLoginHandleRequest {
  login_handle: Uint8Array;
}

export interface AuthAcceptLoginHandleRequest {
  login_handle: Uint8Array;
}

export interface AuthLoginHandlePreview {
  app: SessionApp;
  device: Device;
  location?: string | undefined;
}

export enum AccountKind {
  User = 0,
  Bot = 1,
  Service = 2,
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
}

export interface UserGetRequest {
  user_id: number;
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

export interface UserUpdateMeRequest {
  first_name: string;
  last_name?: string | undefined;
}

export interface SystemPingRequest {
  data: Uint8Array;
}

export interface SystemPingResponse {
  data: Uint8Array;
  server_ts: bigint;
}

export interface SessionResumeRequest {
  sealed_session: Uint8Array;
}

export enum SessionResumeResult {
  Resumed = 1,
  SessionNotFound = 2,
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

export interface SessionRecord {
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
  sessions: Array<SessionRecord>;
}

export interface SessionsRevokeRequest {
  session_id: Uint8Array;
}

export interface SessionsRevokeAllRequest {
  keep_current: boolean;
}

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
}

export interface SyncState {
  revision: bigint;
}

export interface SyncGetDifferenceRequest {
  revision: bigint;
}

export type Event =
  | { kind: "PrivacyUpdated"; settings: PrivacySettings }
  | { kind: "ProfileUpdated"; user: User }
  | { kind: "SessionCreated"; session: SessionRecord }
  | { kind: "SessionUpdated"; session: SessionRecord }
  | { kind: "SessionRemoved"; id: Uint8Array };

export interface Update {
  revision: bigint;
  timestamp: bigint;
  event: Event;
}

export type SyncDifference =
  | { kind: "Current" }
  | { kind: "Changes"; updates: Array<Update>; has_more: boolean }
  | { kind: "Reset" };

export interface AccountSessionTTL {
  days: number;
}

export interface AccountSessionTTLResponse {
  days: number;
  options: Array<number>;
}

export type PrivacyChange =
  | { kind: "Phone"; value: PrivacyVisibility }
  | { kind: "DiscoverByPhone"; value: PrivacyVisibility };

export interface AccountSetPrivacyRequest {
  changes: Array<PrivacyChange>;
}
