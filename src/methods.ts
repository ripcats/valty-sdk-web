// Generated from layer-15.typ by scripts/generate.mjs
// SHA256 ad3bd214556a4050233e9e4e845d5925226999e84849b861869606212ad6f322
import type * as L from "./layer-15.js";
export type Requests = {
  "system.ping": L.SystemPingRequest;
  "auth.createLoginToken": undefined;
  "auth.previewLoginToken": L.AuthPreviewLoginTokenRequest;
  "auth.acceptLoginToken": L.AuthAcceptLoginTokenRequest;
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
  "auth.createLoginToken": L.AuthLoginToken;
  "auth.previewLoginToken": L.AuthLoginTokenPreview;
  "auth.acceptLoginToken": undefined;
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
  "auth.createLoginToken",
  "auth.previewLoginToken",
  "auth.acceptLoginToken",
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
