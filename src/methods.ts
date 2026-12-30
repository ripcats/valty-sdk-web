// Generated from layer-16.typ by scripts/generate.mjs
// SHA256 32419e073cfe84800972797918ab1dd344a108124cff41c905ca022e4ffc702c
import type * as L from "./layer-16.js";
export type Requests = {
  "system.ping": L.SystemPingRequest;
  "auth.confirmLogin": undefined;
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
  "auth.confirmLogin": undefined;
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
  "auth.confirmLogin",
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
