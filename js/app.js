const logEl = document.getElementById('log');
const swStatusEl = document.getElementById('sw-status');
const networkStatusEl = document.getElementById('network-status');

function log(msg) {
  logEl.textContent += `[${new Date().toLocaleTimeString()}] ${msg}\n`;
  logEl.scrollTop = logEl.scrollHeight;
}

/* ---------- индикатор сети ---------- */
function updateNetwork() {
  const online = navigator.onLine;
  networkStatusEl.textContent = online ? 'онлайн' : 'офлайн';
}
window.addEventListener('online', () => { updateNetwork(); log('сеть появилась'); });
window.addEventListener('offline', () => { updateNetwork(); log('сеть пропала'); });
updateNetwork();

/* ---------- регистрация sw ---------- */
let swRegistration = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      swRegistration = await navigator.serviceWorker.register('sw.js');
      swStatusEl.textContent = 'активен';
      log('sw зарегистрирован');
    } catch (err) {
      swStatusEl.textContent = 'ошибка';
      log('ошибка регистрации sw ' + err.message);
    }
  });
} else {
  swStatusEl.textContent = 'не поддерживается';
}

/* ========== установка pwa ========== */
let deferredPrompt = null;
const installBtn = document.getElementById('btn-install');

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.disabled = false;
  log('приложение можно установить (сработал beforeinstallprompt)');
});

installBtn.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  log('Установка: ' + choice.outcome);
  deferredPrompt = null;
  installBtn.disabled = true;
});

window.addEventListener('appinstalled', () => log('pwa установлено'));

/* ========== предзагрузка данных ========== */
async function loadArticles() {
  try {
    const res = await fetch('data/articles.json');
    const items = await res.json();
    document.getElementById('articles').innerHTML = items
      .map((a) => `<li><b>${a.title}</b>${a.text}</li>`)
      .join('');
    log('загружено статей: ' + items.length);
  } catch (err) {
    log('не удалось загрузить статьи: ' + err.message);
  }
}
loadArticles();

/* ========== уведомления ========== */
document.getElementById('btn-enable-push').addEventListener('click', async () => {
  if (!('Notification' in window)) {
    return log('Уведомления не поддерживаются этим браузером.');
  }
  // если уже заблокировано — браузер не покажет запрос, подсказываем как снять блок
  if (Notification.permission === 'denied') {
    return log('Уведомления заблокированы. Снимите блок: 🔒 у адреса → Уведомления → Разрешить, затем перезагрузите страницу.');
  }
  const permission = await Notification.requestPermission();
  log('разрешение на уведомления: ' + permission);
  if (permission === 'denied') {
    log('Вы запретили уведомления. Разрешить можно через 🔒 у адреса → Уведомления.');
  }
});

document.getElementById('btn-send-push').addEventListener('click', async () => {
  if (!('Notification' in window)) {
    return log('Уведомления не поддерживаются этим браузером.');
  }
  if (Notification.permission !== 'granted') {
    return log('Сначала нажмите «разрешить уведомления» (сейчас: ' + Notification.permission + ').');
  }
  try {
    // ждём активный SW и показываем уведомление напрямую через его регистрацию
    // (надёжнее, чем postMessage в active — тот может быть ещё не готов)
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('PWA Roadmap', {
      body: 'тестовое уведомление через sw',
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
    });
    log('уведомление показано');
  } catch (err) {
    log('Не удалось показать уведомление: ' + err.message +
        '. Проверьте разрешение уведомлений браузера в настройках macOS.');
  }
});

/* ========== синхронизация фон ========== */
document.getElementById('btn-queue').addEventListener('click', async () => {
  const input = document.getElementById('sync-input');
  const text = input.value.trim();
  if (!text) return;

  await self.outboxDB.addToOutbox(text);
  input.value = '';
  log(`сообщение "${text}" поставлено в очередь`);

  if (swRegistration && 'sync' in swRegistration) {
    await swRegistration.sync.register('sync-outbox');
    log('запланирована фоновая синхронизация (отправится при появлении сети)');
  } else {
    log('background sync не поддерживается — отправится при событии online');
    if (navigator.onLine) navigator.serviceWorker.controller?.postMessage({ type: 'FLUSH_OUTBOX' });
  }
});

/* ---------- сообщения от sw ---------- */
navigator.serviceWorker?.addEventListener('message', (event) => {
  if (event.data?.type === 'LOG') log('[SW] ' + event.data.message);
});

/* ---------- очистка кэша ---------- */
document.getElementById('btn-clear-cache').addEventListener('click', async () => {
  const keys = await caches.keys();
  await Promise.all(keys.map((k) => caches.delete(k)));
  log('кэш очищен: ' + (keys.join(', ') || '(пусто)'));
});
