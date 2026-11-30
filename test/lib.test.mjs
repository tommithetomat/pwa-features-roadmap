import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setCacheVersion, isValidMessage, renderArticleHTML } from '../scripts/lib.mjs';

test('setCacheVersion заменяет версию в sw.js', () => {
  const src = "const CACHE_VERSION = 'v2';\nconst X = 1;";
  const out = setCacheVersion(src, 'abc123');
  assert.equal(out, "const CACHE_VERSION = 'abc123';\nconst X = 1;");
});

test('setCacheVersion не трогает исходник без нужной строки', () => {
  const src = 'const OTHER = 1;';
  assert.equal(setCacheVersion(src, 'abc123'), src);
});

test('isValidMessage: пустое и пробелы — невалидно', () => {
  assert.equal(isValidMessage(''), false);
  assert.equal(isValidMessage('   '), false);
  assert.equal(isValidMessage(null), false);
});

test('isValidMessage: нормальный текст — валидно', () => {
  assert.equal(isValidMessage('привет'), true);
});

test('isValidMessage: слишком длинное — невалидно', () => {
  assert.equal(isValidMessage('a'.repeat(501)), false);
});

test('renderArticleHTML формирует корректный <li>', () => {
  assert.equal(
    renderArticleHTML({ title: 'Заголовок', text: 'Текст' }),
    '<li><b>Заголовок</b>Текст</li>'
  );
});
