// Чистые функции — их легко покрыть юнит-тестами (test/lib.test.mjs).
// setCacheVersion реально используется сборкой (scripts/build.mjs),
// остальные две повторяют логику, встроенную в браузерный app.js.

/**
 * Подставляет новую версию кэша в исходник Service Worker.
 * Так на каждом деплое sw.js меняется → клиенты получают свежий кэш.
 */
export function setCacheVersion(source, version) {
  return source.replace(
    /const CACHE_VERSION = ['"][^'"]*['"];/,
    `const CACHE_VERSION = '${version}';`
  );
}

/** Валидно ли сообщение для очереди фоновой синхронизации. */
export function isValidMessage(text) {
  return typeof text === 'string' && text.trim().length > 0 && text.trim().length <= 500;
}

/** HTML одной статьи для списка на странице. */
export function renderArticleHTML(article) {
  return `<li><b>${article.title}</b>${article.text}</li>`;
}
