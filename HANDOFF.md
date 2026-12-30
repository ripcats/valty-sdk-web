# Valty UI · Layer 14

Используйте точную версию без ^ или ~. В X.Y.Z число Y должно совпадать с Layer сервера.

1. Установите `@valty-sdk/web@1.14.0` либо локальный архив `valty-sdk-web-1.14.0.tgz`. Обновите оба WASM и JS одновременно, очистите кэш старых ассетов. Protocol 1 сохранён. Layer 13 отклоняется при рукопожатии. Сохраните ключи сессии, SDK заново загрузит профиль и курсор старого формата.
2. Во всех ответах с User и в ProfileUpdated используйте экспортированные AccountKind (User, Bot, Service), AccountStatus (Available, Frozen, Deleted) и AccountWarning (Scam, Fake). Заменяйте профиль целиком. В user.updateMe передавайте только first_name и last_name.
3. Рисуйте галочку только при verified === true. Сравнивайте warning явно с AccountWarning.Scam (0) и AccountWarning.Fake (1). Метка может отсутствовать. При Frozen галочка скрыта. Для Deleted покажите Deleted account, уберите фамилию, номер и метки из представления и кэша.
4. Проверьте восстановление старой сессии, смену Scam на Fake, снятие метки, переход Frozen → Available и удаление. При UnsupportedLayer предложите обновить клиент. Unknown CID сам по себе не доказывает несовместимость слоя.
