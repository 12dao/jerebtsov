/* One commit for content and all of its new media. Never force the branch. */
window.jxPublish = async function (token, baseline, draft, uploads, progress) {
  'use strict';
  if (!/^github_pat_[a-zA-Z0-9_]+$/.test(token)) throw new Error('Нужен fine-grained токен GitHub с префиксом github_pat_.');
  async function api(endpoint, method = 'GET', body, raw = false) {
    let response;
    try {
      response = await fetch('https://api.github.com/repos/12dao/jerebtsov/' + endpoint, {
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
      if ([401,403,404].includes(response.status)) throw new Error('GitHub не дал доступ. Проверьте срок действия токена, репозиторий и право записи Contents.');
      if ([409,422].includes(response.status)) throw new Error('Не удалось обновить ветку main. Проверьте, не изменилась ли она. Черновик сохранён в этой вкладке.');
      throw new Error('Ошибка GitHub (' + response.status + '). Черновик остался в этой вкладке.');
    }
    return raw ? response.text() : response.json();
  }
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
  return { sha: commit.sha, content };
};
