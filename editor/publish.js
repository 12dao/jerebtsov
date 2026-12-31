/* Keep the GitHub credential private to the editor. Nothing in the draft or
   published site contains credentials. A remembered login trusts this browser
   profile and origin, including scripts served from other paths on the origin. */
window.jxPublisher = (() => {
  'use strict';
  if (window !== window.top) return;
  const database = 'jx-12dao-jerebtsov-editor';
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(database) : null;
  let memory = '', saved = false;
  function notify(change) {
    if (change) channel?.postMessage(change);
    window.dispatchEvent(new Event('jx-login-change'));
  }
  if (channel) channel.onmessage = event => {
    if (event.data === 'logout') {
      saved = false;
      memory = '';
      notify();
    } else if (event.data === 'login' && !memory) restore();
  };

  function storage(action, record) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open(database, 1);
      open.onupgradeneeded = () => open.result.createObjectStore('login');
      open.onerror = () => reject(open.error);
      open.onblocked = () => reject(new Error('Хранилище занято.'));
      open.onsuccess = () => {
        const db = open.result;
        try {
          const transaction = db.transaction('login', action === 'get' ? 'readonly' : 'readwrite');
          const store = transaction.objectStore('login');
          const request = action === 'put' ? store.put(record, 'github') : store[action]('github');
          transaction.oncomplete = () => resolve(request.result);
          transaction.onabort = () => reject(transaction.error);
        } catch (error) {
          reject(error);
        } finally {
          db.close();
        }
      };
    });
  }

  async function restore() {
    try { saved = Boolean(await storage('get')); }
    catch (_) { saved = false; }
    notify();
  }
  async function remember(token, persist) {
    if (persist) {
      try {
        const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(token));
        await storage('put', { key, iv, cipher });
        saved = true;
        memory = '';
        notify('login');
        return;
      } catch (_) { /* A restricted profile may only support a tab session. */ }
    }
    memory = token;
    saved = false;
    notify();
  }
  async function signOut() {
    if (saved) {
      try { await storage('delete'); }
      catch (_) { throw new Error('Не удалось удалить вход. Очистите данные сайта в настройках браузера.'); }
    }
    saved = false;
    memory = '';
    notify('logout');
  }
  async function credential() {
    if (memory) return memory;
    if (saved) {
      try {
        const { key, iv, cipher } = await storage('get');
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
        const token = new TextDecoder().decode(plain);
        if (/^github_pat_[a-zA-Z0-9_]+$/.test(token)) return token;
      } catch (_) { /* Missing or unreadable browser data. */ }
      await signOut();
    }
    throw new Error('Войдите заново. Изменения остались в этой вкладке.');
  }

  function github(token) {
    if (!/^github_pat_[a-zA-Z0-9_]+$/.test(token)) throw new Error('Нужен fine-grained токен GitHub с префиксом github_pat_.');
    return async function api(endpoint, method = 'GET', body, raw = false) {
      let response;
      try {
        response = await fetch('https://api.github.com/repos/12dao/jerebtsov' + (endpoint ? '/' + endpoint : ''), {
          method, cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
          headers: {
            Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
            Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json'
          },
          body: body && JSON.stringify(body)
        });
      } catch (_) {
        throw new Error('Нет ответа от GitHub. Проверьте подключение и состояние сайта перед повторной попыткой.');
      }
      if (!response.ok) {
        if (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0') {
          throw new Error('Достигнут лимит запросов GitHub. Повторите публикацию позже.');
        }
        if ([401,403,404].includes(response.status)) {
          if (saved || memory) await signOut();
          throw new Error('GitHub не дал доступ. Проверьте срок действия токена, репозиторий и право записи Contents.');
        }
        if ([409,422].includes(response.status)) throw new Error('Не удалось обновить ветку main. Проверьте, не изменилась ли она. Черновик сохранён в этой вкладке.');
        throw new Error('Ошибка GitHub (' + response.status + '). Черновик остался в этой вкладке.');
      }
      return raw ? response.text() : response.json();
    };
  }
  async function signIn(token, persist) {
    const repo = await github(token)('');
    if (repo.permissions?.push === false) throw new Error('Этот аккаунт не может публиковать изменения в 12dao/jerebtsov.');
    await remember(token, persist);
  }

  // Save new credentials only after GitHub has accepted the publication.
  async function publish(baseline, draft, uploads, progress, token, persist) {
    if (!token && navigator.userActivation && !navigator.userActivation.isActive) {
      throw new Error('Для публикации нажмите кнопку в редакторе.');
    }
    const api = github(token || await credential());
    const toBase64 = blob => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    progress('Проверяю текущую версию сайта…');
    const head = (await api('git/ref/heads/main')).object.sha;
    const remote = await api('contents/assets/edits.js?ref=' + head, 'GET', undefined, true);
    const match = /^window\.JX_EDITS=(\{[\s\S]*\});\s*$/.exec(remote);
    if (!match || JSON.stringify(JSON.parse(match[1])) !== JSON.stringify(baseline)) {
      throw new Error('На сайте уже есть другие правки. Публикация остановлена, чтобы их не затереть. Скопируйте свои изменения перед обновлением страницы.');
    }
    const base = (await api('git/commits/' + head)).tree.sha;
    const content = 'window.JX_EDITS=' + JSON.stringify(draft).replace(/</g, '\\u003c') + ';\n';
    const tree = [{ path: 'assets/edits.js', type: 'blob', mode: '100644', content }];
    const paths = [...new Set(Object.values(draft).flatMap(page => Object.values(page.images || {})))].filter(path => uploads.has(path));
    let i = 0;
    for (const path of paths) {
      if (!/^\.\/assets\/uploads\/[a-f0-9-]{36}\.webp$/.test(path)) throw new Error('Неверный путь фотографии.');
      progress('Загружаю фото ' + (++i) + ' из ' + paths.length + '…');
      const blob = await api('git/blobs', 'POST', { encoding: 'base64', content: await toBase64(uploads.get(path).blob) });
      tree.push({ path: path.slice(2), type: 'blob', mode: '100644', sha: blob.sha });
    }
    progress('Сохраняю изменения…');
    const next = await api('git/trees', 'POST', { base_tree: base, tree });
    const commit = await api('git/commits', 'POST', {
      message: 'Обновить материалы сайта из редактора', tree: next.sha, parents: [head]
    });
    await api('git/refs/heads/main', 'PATCH', { sha: commit.sha, force: false });
    if (token) await remember(token, persist);
    return { sha: commit.sha, content };
  }
  return Object.freeze({
    restore, signIn, signOut, publish,
    get signedIn() { return saved || Boolean(memory); },
    get remembered() { return saved; }
  });
})();
