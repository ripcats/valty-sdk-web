// Generated from layer-2.typ (generated bindings)
// SHA256 93ef9787160eb14d2745c5351221f4bce24e11b4a963f9b0d2d748e9ad74901c
import type * as L from "./layer-2.js";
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
  "storage.getConfig": undefined;
  "storage.createUpload": L.StorageCreateUploadRequest;
  "storage.getUpload": L.StorageGetUploadRequest;
  "storage.uploadPart": L.StorageUploadPartRequest;
  "storage.completeUpload": L.StorageCompleteUploadRequest;
  "storage.cancelUpload": L.StorageCancelUploadRequest;
  "storage.getFile": L.StorageGetFileRequest;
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
  "storage.getConfig": L.StorageGetConfigResponse;
  "storage.createUpload": L.Upload;
  "storage.getUpload": L.Upload;
  "storage.uploadPart": undefined;
  "storage.completeUpload": L.File;
  "storage.cancelUpload": undefined;
  "storage.getFile": L.StorageGetFileResponse;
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
  "storage.getConfig",
  "storage.createUpload",
  "storage.getUpload",
  "storage.uploadPart",
  "storage.completeUpload",
  "storage.cancelUpload",
  "storage.getFile",
  "sync.getState",
  "sync.getDifference",
] as const;
