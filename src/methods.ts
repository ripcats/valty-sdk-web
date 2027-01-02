// Generated from layer-3.typ (generated bindings)
// SHA256 965fd57373af81ee9cbe1a9d3ac2e48c46be5f33ff2b345b522b7e245938b1b0
import type * as L from "./layer-3.js";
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
  "user.setAvatar": L.UserSetAvatarRequest;
  "user.deleteAvatar": undefined;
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
  "user.setAvatar": L.File;
  "user.deleteAvatar": undefined;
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
  "user.setAvatar",
  "user.deleteAvatar",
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
