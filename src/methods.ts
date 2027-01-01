// Generated from layer-1.typ (generated bindings)
// SHA256 8bf7200afb8ba0f2d7f8ba1444c052057645d5ca2bb81215149435c7e501ceaa
import type * as L from "./layer-1.js";
export type Requests = {
  "system.ping": L.SystemPingRequest;
  "auth.sendCode": L.AuthSendCodeRequest;
  "auth.verifyCode": L.AuthVerifyCodeRequest;
  "auth.signUp": L.AuthSignUpRequest;
  "auth.createLoginHandle": undefined;
  "auth.previewLoginHandle": L.AuthPreviewLoginHandleRequest;
  "auth.acceptLoginHandle": L.AuthAcceptLoginHandleRequest;
  "auth.confirmLogin": undefined;
  "session.resume": L.SessionResumeRequest;
  "user.getMe": undefined;
  "user.updateMe": L.UserUpdateMeRequest;
  "user.get": L.UserGetRequest;
  "user.resolvePhone": L.UserResolvePhoneRequest;
  "account.getPrivacy": undefined;
  "account.setPrivacy": L.AccountSetPrivacyRequest;
  "account.getSessionTTL": undefined;
  "account.setSessionTTL": L.AccountSetSessionTTLRequest;
  "sessions.list": undefined;
  "sessions.revoke": L.SessionsRevokeRequest;
  "sessions.revokeAll": L.SessionsRevokeAllRequest;
  "sync.getState": undefined;
  "sync.getDifference": L.SyncGetDifferenceRequest;
};
export type Responses = {
  "system.ping": L.SystemPingResponse;
  "auth.sendCode": L.AuthSendCodeResponse;
  "auth.verifyCode": L.AuthVerifyCodeResult;
  "auth.signUp": L.AuthSession;
  "auth.createLoginHandle": L.AuthLoginHandle;
  "auth.previewLoginHandle": L.AuthLoginHandlePreview;
  "auth.acceptLoginHandle": undefined;
  "auth.confirmLogin": undefined;
  "session.resume": L.SessionResumeResult;
  "user.getMe": L.User;
  "user.updateMe": L.User;
  "user.get": L.User;
  "user.resolvePhone": L.User;
  "account.getPrivacy": L.PrivacySettings;
  "account.setPrivacy": undefined;
  "account.getSessionTTL": L.AccountGetSessionTTLResponse;
  "account.setSessionTTL": undefined;
  "sessions.list": L.SessionsListResponse;
  "sessions.revoke": undefined;
  "sessions.revokeAll": undefined;
  "sync.getState": L.SyncState;
  "sync.getDifference": L.SyncDifference;
};
export const methods = [
  "system.ping",
  "auth.sendCode",
  "auth.verifyCode",
  "auth.signUp",
  "auth.createLoginHandle",
  "auth.previewLoginHandle",
  "auth.acceptLoginHandle",
  "auth.confirmLogin",
  "session.resume",
  "user.getMe",
  "user.updateMe",
  "user.get",
  "user.resolvePhone",
  "account.getPrivacy",
  "account.setPrivacy",
  "account.getSessionTTL",
  "account.setSessionTTL",
  "sessions.list",
  "sessions.revoke",
  "sessions.revokeAll",
  "sync.getState",
  "sync.getDifference",
] as const;
