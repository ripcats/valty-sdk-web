// Generated from layer-13.typ by scripts/generate.mjs
// SHA256 18dcf4ed91379c5b2258dc74e2c6aaf10f2c83b6877dd343bb3f0fdc66178ff1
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

export interface User {
  user_id: number;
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
