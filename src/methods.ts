// Generated from layer-14.typ by scripts/generate.mjs
// SHA256 6759223b9fb6476e148f921c5992d8e3a7de581f989e5bc01711c9ffad75d985
import type * as L from "./layer-14.js";
export type Requests = {
  "system.ping": L.SystemPingRequest;
  "auth.sendCode": L.AuthSendCodeRequest;
  "auth.verifyCode": L.AuthVerifyCodeRequest;
  "auth.signUp": L.AuthSignUpRequest;
  "session.resume": L.SessionResumeRequest;
  "sync.getState": undefined;
  "sync.getDifference": L.SyncGetDifferenceRequest;
  "sessions.list": undefined;
  "sessions.revoke": L.SessionsRevokeRequest;
  "sessions.revokeAll": L.SessionsRevokeAllRequest;
  "user.getMe": undefined;
  "user.resolvePhone": L.UserResolvePhoneRequest;
  "user.get": L.UserGetRequest;
  "user.updateMe": L.UserUpdateMeRequest;
  "account.getPrivacy": undefined;
  "account.setPrivacy": L.AccountSetPrivacyRequest;
  "account.getSessionTTL": undefined;
  "account.setSessionTTL": L.AccountSessionTTL;
};
export type Responses = {
  "system.ping": L.SystemPingResponse;
  "auth.sendCode": L.AuthCodeSent;
  "auth.verifyCode": L.AuthVerifyResult;
  "auth.signUp": L.AuthSession;
  "session.resume": L.SessionResumeResult;
  "sync.getState": L.SyncState;
  "sync.getDifference": L.SyncDifference;
  "sessions.list": L.SessionsListResponse;
  "sessions.revoke": undefined;
  "sessions.revokeAll": undefined;
  "user.getMe": L.User;
  "user.resolvePhone": L.User;
  "user.get": L.User;
  "user.updateMe": L.User;
  "account.getPrivacy": L.PrivacySettings;
  "account.setPrivacy": undefined;
  "account.getSessionTTL": L.AccountSessionTTLResponse;
  "account.setSessionTTL": undefined;
};
export const methods = [
  "system.ping",
  "auth.sendCode",
  "auth.verifyCode",
  "auth.signUp",
  "session.resume",
  "sync.getState",
  "sync.getDifference",
  "sessions.list",
  "sessions.revoke",
  "sessions.revokeAll",
  "user.getMe",
  "user.resolvePhone",
  "user.get",
  "user.updateMe",
  "account.getPrivacy",
  "account.setPrivacy",
  "account.getSessionTTL",
  "account.setSessionTTL",
] as const;
