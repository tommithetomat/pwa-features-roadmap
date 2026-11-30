// Плоский конфиг ESLint (v9). Делит код на два мира:
//  - браузерный (js/**, sw.js) с глобалами window/navigator/caches/self и т.п.;
//  - node-скрипты (scripts/**, test/**) со стандартными глобалами Node.
import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,

  // не линтим результат сборки
  { ignores: ['dist/**'] },

  // браузерный код приложения и Service Worker
  {
    files: ['js/**/*.js', 'sw.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
      },
    },
    rules: {
      'no-unused-vars': 'warn',
    },
  },

  // node-скрипты сборки и тесты
  {
    files: ['scripts/**/*.mjs', 'test/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
];
