# Valty Web SDK

[English](https://www.npmjs.com/package/@valty-sdk/web) · **Русский**

`@valty-sdk/web` · **3.3.0** · Layer 3 · TypeScript · WebAssembly

Браузерный клиент Valty с отдельным соединением для каждого аккаунта. SDK устанавливает защищённое соединение, отправляет запросы, восстанавливает вход и применяет обновления по порядку. Все 22 RPC типизированы. Пакет не требует дополнительных библиотек во время работы.

[Быстрый старт](#start) · [Вход](#auth) · [Хранение](#storage) · [Методы](#rpc) · [События](#events) · [Низкий уровень](#raw) · [Ошибки](#errors)

<a id="start"></a>
## Быстрый старт

```sh
npm install --save-exact @valty-sdk/web@3.3.0
```

Нужен браузер с поддержкой ES-модулей, WebAssembly и WebSocket. Открывайте приложение по **HTTPS**. Передайте числовой ID и хэш Base64URL, выданные вашему приложению. В поле version укажите версию своего клиента.

```ts
import { ValtyClient } from "@valty-sdk/web";

export async function connectAccount(id: number, hash: string) {
  const client = new ValtyClient({
    dc: 1,
    app: { id, hash, version: "1.0.0" },
    storage: "indexedDB",
    namespace: "account-1",
  });

  client.on("sessions.revoked", () => console.info("Session ended"));
  client.on("error", (error) => console.error(error));
  await client.connect();

  if (client.authorized) {
    const me = await client.user.getMe();
    console.log(me.first_name);
  }

  return client;
}
```

Создайте клиент один раз для каждого аккаунта через `const client = await connectAccount(appId, appHash)`. Дальше в примерах используется этот экземпляр. **Connected** означает, что соединение установлено. **Authorized** означает, что сервер принял сессию. При первом запуске браузер может подключиться до входа пользователя.

Проверить соединение до входа можно через ping.

```ts
const pong = await client.system.ping({ data: Uint8Array.of(1, 2, 3) });
console.log(pong.server_ts);
```

<a id="auth"></a>

## Переход на SDK 2

Уберите `url` и `pinnedServerKey`. Выберите `dc: 1` или пропустите параметр. Другие DC пока недоступны. Низкоуровневый клиент принимает `handshake.finish(serverHello)` и `client.finishHandshake(serverHello)`. WASM проверяет подпись по ключу выбранного DC. При ошибке подписи соединение закрывается. Обновляйте JS и оба WASM вместе из доверенного пакета.

Сохраните прежние app ID, namespace, origin и хранилище. SDK перенесёт запись официального сервера из SDK 1 в пространство DC1 при первом открытии. Пользовательские адреса не переносятся.

Публичный ключ Ed25519 для проверки подписи DC1 встроен в WASM. Его значение в hex

```text
58cfdfe5b670ca00b2d228ed8d269467ce4b8819c07b6109d9418bb995cc7f92
```

## Вход и регистрация

Запускайте этот сценарий, если `client.authorized` имеет значение false. Сохраните code_handle с первого шага до ввода пятизначного кода. Передавайте код строкой, чтобы сохранить начальные нули.

```ts
async function signIn(
  client: ValtyClient,
  phone: string,
  readCode: () => Promise<string>,
  readFirstName: () => Promise<string>,
) {
  const { code_handle } = await client.auth.sendCode(phone);
  const result = await client.auth.verifyCode({
    code_handle,
    code: await readCode(),
  });

  if (result.kind === "SignupRequired") {
    await client.auth.signUp({
      signup_handle: result.details.signup_handle,
      first_name: await readFirstName(),
    });
  }

  return client.user.getMe();
}
```

SDK сам завершает авторизацию и сохраняет сессию. Для переноса существующей сессии подключитесь без входа и передайте её 49 байт в `client.session.resume({ sealed_session })`. Перед удалением исходной копии проверьте, что метод вернул `SessionResumeResult.Resumed`.

### Обработка ввода

Указывайте код страны. SDK удаляет разделители, отклоняет номера с буквами, обрезает пробелы по краям имени и очищает пустую фамилию. Проверка выполняется до отправки запроса. Сервер также проверяет все поля.

```ts
import { utils } from "@valty-sdk/web";

utils.normalizePhone("+1 (202) 555-0142"); // "12025550142"
utils.normalizeCode("01 234");              // "01234"
utils.isValidPhone("+7abc");                // false
```

## Вход по QR

На подключаемом устройстве вызовите метод после connect(). Передайте свою функцию отрисовки QR. Она получит новую ссылку через 30 секунд. Для отмены вызовите controller.abort(), соединение закроется.

```ts
const controller = new AbortController();
const session = await desktop.auth.loginWithQR({
  signal: controller.signal,
  onQR: ({ url, expiresAt }) => renderQRCode(url, Number(expiresAt) * 1000),
});
```

На авторизованном устройстве покажите сведения о приложении, устройстве и доступную геолокацию. Подтверждайте только вход, который вы сами начали.

```ts
const preview = await phone.auth.previewQR(scannedUrl);
if (await confirmLogin(preview)) {
  await phone.auth.acceptQR(scannedUrl);
}
```

На уровне RPC метод `auth.createLoginHandle` возвращает `login_handle` (32 байта) и `expires_at`. Для `auth.previewLoginHandle` и `auth.acceptLoginHandle` передайте объект `{ login_handle }`. В ссылке `valty://login?handle=...` значение кодируется в Base64URL без дополнения. Методы `loginWithQR`, `previewQR` и `acceptQR` выполняют преобразование автоматически.

После `auth.loginAccepted` SDK сохраняет AuthSession и автоматически вызывает `auth.confirmLogin` на том же соединении. Сервер ждёт 10 секунд с отправки push. Только после подтверждения создаётся сессия и начинается синхронизация. Если ответ потерян, переподключитесь с сохранёнными данными. Если подтверждение не дошло, потребуется новый QR. Секретная ссылка содержит одноразовый дескриптор, не пишите её в лог. При `LoginHandleInvalid` отсканируйте свежий код. При `SessionTooFresh` используйте доверенное устройство.

<a id="storage"></a>

## Сессии и хранение

| storage | Сохраняет вход после F5 | Когда использовать |
|---|---|---|
| `"memory"` | Нет | По умолчанию. Подходит для общих устройств. |
| `"indexedDB"` | Да | Асинхронное хранение для постоянного входа. |
| `"localStorage"` | Да | Простое хранение с синхронной записью браузером. |
| `ValtyStorage` | Зависит от адаптера | Реализуйте асинхронные get, set и remove. |

Ключ записи включает ID дата-центра, ID приложения и namespace. Назначьте каждому аккаунту отдельный стабильный namespace. Вкладки с одинаковыми настройками используют одну запись. При одновременной записи сохраняется последнее значение.

> **Конфиденциальность** — В постоянном хранилище лежат данные для восстановления входа, ID сессии и аккаунта, а при автоматической синхронизации также профиль с номером телефона и ревизия. Скрипты того же origin могут читать эти данные. Не выводите ключи сессии в логи и не подключайте недоверенные скрипты. SDK не сохраняет SMS-коды.

| Действие | Локальная запись | Сессия на сервере |
|---|---|---|
| `client.close()` | Сохраняется | Действует |
| `await client.clearSession()` | Удаляется | Действует |
| `await client.logout()` | Удаляется после успеха | Отзывается |
| Отзыв или истечение срока | Удаляется при уведомлении или отказе в восстановлении | Недействительна |

При закрытии экрана используйте close. Для выхода из аккаунта используйте logout. Для этого нужно подключение.

<a id="rpc"></a>

## Справочник RPC

Все группы доступны через `client`. Методы с пустым запросом вызываются без аргументов. Бинарные поля имеют тип Uint8Array, 64-битные числа — bigint. Скрытый номер телефона приходит как undefined.

| API | RPC |
|---|---|
| `system` | `ping` |
| `auth` | `sendCode`, `verifyCode`, `signUp`, `createLoginHandle`, `previewLoginHandle`, `acceptLoginHandle`, `confirmLogin` |
| `session` | `resume` |
| `sessions` | `list`, `revoke`, `revokeAll` |
| `user` | `getMe`, `get`, `resolvePhone`, `updateMe` |
| `account` | `getPrivacy`, `setPrivacy`, `getSessionTTL`, `setSessionTTL` |
| `sync` | `getState`, `getDifference` |

### Как изменить одну настройку

Пример скрывает номер и сохраняет прежнюю настройку поиска по номеру. Варианты срока неактивности для интерфейса берите из options.

```ts
import { PrivacyVisibility } from "@valty-sdk/web";

await client.account.setPrivacy({
  changes: [{ kind: "Phone", value: PrivacyVisibility.Nobody }],
});

const { days, options } = await client.account.getSessionTTL();
if (days !== 30 && options.includes(30)) {
  await client.account.setSessionTTL(30);
}
```

<a id="events"></a>

## События и восстановление

Оформляйте подписки до подключения. Каждая подписка возвращает функцию отписки.

```ts
const off = client.on("ProfileUpdated", ({ user }) => {
  console.log(user.first_name);
});

client.on("sync.reset", ({ revision }) => console.log(revision));
client.on("disconnected", (error) => console.warn(error.message));

// При закрытии экрана вызовите функцию отписки.
off();
```

- События клиента включают connected, disconnected, reconnecting, authorized и error.
- Сервер присылает system.pushReady, sessions.revoked и sync.update. Для отдельных изменений есть ProfileUpdated, PrivacyUpdated, SessionCreated, SessionUpdated и SessionRemoved. Применяйте каждое изменение один раз, выбрав общий или отдельный обработчик.
- SDK восстанавливает пропущенные события от сохранённой ревизии. Профиль и курсор записываются вместе. После sync.reset перечитайте открытые экраны со своим кешем. Текущие локальные данные доступны через `client.profile` и `client.revision`.
- Если приложение само ведёт курсор, задайте `autoSync: false`. Для отключения переподключений задайте `reconnect: false`. Прерванные RPC автоматически не повторяются.

<a id="raw"></a>
## Низкоуровневый API и свой транспорт

Метод raw.invoke отправляет типизированный запрос без нормализации. Метод raw.request позволяет работать с бинарным ответом и самостоятельно обрабатывать ошибки RPC.

```ts
const { user_id } = await client.user.getMe();
const user = await client.raw.invoke("user.get", { user_id });

const data = client.raw.encode("user.get", { user_id });
const reply = await client.raw.request("user.get", data);

if (reply.ok) {
  const profile = client.raw.decode("user.get", reply.data);
  console.log(profile.first_name);
} else {
  console.warn(reply.errorCode, reply.retryAfterMs);
}
```

При ручном входе через raw вызовите `client.raw.authorize()` после подтверждения входа сервером и управляйте хранением и синхронизацией самостоятельно. Для своего транспорта импортируйте `initValtyProtocol`, `ValtyProtocolClient`, `encodeRequest` и `decodePayload` из `@valty-sdk/web/core`.

<a id="errors"></a>
## Решение проблем

| Симптом | Что проверить |
|---|---|
| WebSocket не подключается | Используйте HTTPS, DC1 и актуальные JS и WASM. Адрес DC1 — `wss://api.ripcats.pw:20543/`. |
| Не загружается WASM | Отдавайте оба файла ниже с MIME `application/wasm`. Обновляйте JS и WASM одновременно. |
| UnsupportedLayer | Сверьте Layer клиента и сервера, обновите кеш файлов. |
| InvalidCode | Локальная ValtyValidationError. Введите пять цифр. Запрос не отправлен. |
| CodeInvalid | Сервер отклонил код. Повторите ввод с тем же code_handle. |
| CodeHandleInvalid | Удалите code_handle и предложите запросить новый код. |
| CodeExpired | Срок кода истёк. Предложите запросить новый. |
| Forbidden | Действие запрещено. Не повторяйте запрос автоматически. |
| InvalidAppCredentials | Убедитесь, что app.id и app.hash принадлежат одному зарегистрированному приложению. |
| ValtyValidationError | Посмотрите field и code. Исправьте данные до отправки. |
| ValtyRpcError | Проверьте code и retryAfterMs. При RateLimited дождитесь окончания паузы. |
| ValtyStorageError | Проверьте разрешения браузера и доступное место. |

### Размещение WebAssembly

SDK ищет оба файла рядом с соответствующими JS-модулями. Если сборщик переносит файлы, передайте пути в параметре wasm первого клиента. Остальные экземпляры на странице используют те же модули.

```ts
const wasm = {
  core: "/assets/valty_protocol_wasm_bg.wasm",
  layer: "/assets/valty_layer_wasm_bg.wasm",
};
```


## Профиль в Layer 3

Поле `kind` различает Service (0) и User (1). Поле `status` принимает Available, Frozen или Deleted. Показывайте галочку при `user.verified === true`. У Deleted отображается Deleted account без фамилии, номера и меток.

Проверяйте `user.warning === AccountWarning.Scam` или `user.warning === AccountWarning.Fake`. Проверка на истинность пропустит Scam со значением 0. При ProfileUpdated заменяйте профиль целиком.

## Нумерация релизов

В версии `X.Y.Z` числа обозначают поколение SDK, Layer схемы и номер сборки. Перед тестами и упаковкой один раз выполните `npm run release`. Скрипт читает активную схему Typikon, увеличивает Z на том же Layer и сбрасывает Z при смене Layer. Команда `npm run release -- --major` увеличивает X и сбрасывает Z. Сборка и повторная упаковка сохраняют версию. Фиксируйте точную версию npm под Layer сервера.

## Сборка и тестирование

Используйте Node.js 24 и npm. Для сборки TypeScript-клиента достаточно файлов этого репозитория. Два готовых WASM-модуля и их JS-обёртки взяты из сборки SDK.

```sh
npm ci
npm test
npm pack
```

Тесты проверяют публичные типы, валидацию, хранение, порядок обновлений и загрузку WASM. Чтобы обновить каталог RPC по схеме `schemas/layer-3.typ`, установите Typikon CLI и выполните `npm run generate`. При изменении бинарной схемы потребуется соответствующий WASM-кодек.

### Файлы

После входа можно загрузить Blob и скачать его из другой сессии того же аккаунта.

```ts
const config = await client.storage.getConfig();
const file = await client.storage.upload(blob, {
  onUpload: upload => saveHandle(upload.upload_handle),
  onProgress: fraction => console.log(fraction),
});
const copy = await client.storage.download(file);
```

Для продолжения в той же сессии передайте исходный Blob и параметр `{ resume: upload_handle }`. После потери ответа на завершение повторите `completeUpload({ upload_handle })`. Для отмены используйте `cancelUpload({ upload_handle })`. AbortSignal прерывает планирование новых частей. Низкоуровневый метод `getFile` принимает file_id, access_handle, offset (bigint) и limit, возвращает объект с полем data.

## Аватарка

Передайте статичный JPEG, PNG или WebP до 10 МиБ. Сервер вырежет квадрат по центру и вернёт WebP 640×640. У каждого зрителя свой временный доступ. При FileHandleInvalid заново запросите профиль. После удаления поле avatar отсутствует.

```ts
const source = await client.storage.upload(photo);
const avatar = await client.user.setAvatar({ file_id: source.file_id });
const bytes = await client.storage.download(avatar);
const webp = new Blob([bytes], { type: "image/webp" });
```

```ts
await client.user.deleteAvatar();
```
