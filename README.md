# PWA Features Roadmap + CI/CD

Тестовый PWA-проект (манифест, кэш, push, фоновая синхронизация, офлайн)
с настроенным пайплайном **GitHub Actions → GitHub Pages**.

## Локальный запуск приложения

PWA требует `http://localhost` или `https`:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Пайплайн (CI/CD)

Скрипты проекта:

```bash
npm install     # установка инструментов (создаёт package-lock.json)
npm run lint    # проверка кода ESLint
npm test        # юнит-тесты (node --test)
npm run build   # сборка в dist/ + подстановка версии кэша в sw.js
```

Сборку можно параметризовать через переменные окружения:

```bash
CACHE_VERSION=$(git rev-parse --short HEAD) APP_ENV=production npm run build
```

### Схема пайплайна

```
install ─┬─ lint ─┐
         └─ test ─┴─ build ─ deploy (только main → GitHub Pages)
```

- `lint` и `test` — **параллельно** (независимы);
- `build` — строго **после** обоих;
- `deploy` — только с ветки `main`, публикует `dist/` на GitHub Pages.

Файл пайплайна: [.github/workflows/ci.yml](.github/workflows/ci.yml).

### Как включить на GitHub

1. Создать репозиторий, запушить проект (этот каталог — корень репо).
2. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. (Опционально) **Settings → Environments → production** — правила и секреты.
4. Пуш в `main` запускает пайплайн; вкладка **Actions** покажет этапы,
   вкладка **Environments → production** — ссылку на опубликованный сайт.

## Структура (добавленное для CI/CD)

```
.github/workflows/ci.yml   пайплайн GitHub Actions
package.json               скрипты lint/test/build
eslint.config.mjs          конфиг линтера
scripts/build.mjs          сборка dist/ + версия кэша
scripts/lib.mjs            чистые функции (используются сборкой/тестами)
test/lib.test.mjs          юнит-тесты
dist/                      результат сборки (в .gitignore)
```

## Соответствие ТЗ по CI/CD

| Пункт | Где |
|---|---|
| install → lint → test → build → deploy | `.github/workflows/ci.yml` |
| что параллелить / что последовательно | `lint`+`test` параллельно, `build`→`deploy` последовательно |
| окружения dev/staging/production | `APP_ENV` в build + `environment: production` в deploy |
| переменные и секреты | `env:` + `${{ vars.* }}` / `${{ secrets.* }}` |
| деплой артефакта на статический хостинг | `upload-pages-artifact` + `deploy-pages` → GitHub Pages |

Теория (CI vs CD, стратегии деплоя rolling/blue-green/canary) — в пояснении в чате.
