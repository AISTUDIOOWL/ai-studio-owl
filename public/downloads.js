// World Owl Survival downloads page.
// Loaded as an external script so that /downloads.html can run under a strict CSP (script-src 'self').
(function () {
  'use strict';

  const status = document.querySelector('#status');
  const grid = document.querySelector('section');

  document.querySelector('#lang').addEventListener('click', function () {
    const pt = document.getElementById('pt');
    const en = document.getElementById('en');
    pt.hidden = !pt.hidden;
    en.hidden = !en.hidden;
    document.documentElement.lang = pt.hidden ? 'en' : 'pt-BR';
  });

  const beta = location.pathname.endsWith('/owl-test.html') ||
    new URLSearchParams(location.search).get('channel') === 'test';
  if (beta) document.querySelector('nav span').textContent = 'TESTE ONLINE';

  // Reasons are kept apart so that a missing channel is not reported as a validation failure.
  class FeedUnavailable extends Error {}
  class FeedInvalid extends Error {}

  async function loadFeed() {
    let response;
    try {
      response = await fetch('/data/owl-' + (beta ? 'test' : 'signed') + '.json', { cache: 'no-store' });
    } catch (e) {
      throw new FeedUnavailable();
    }
    // A host that answers a missing file with an HTML fallback page counts as "not published", not as a bad feed.
    if (!response.ok || !/json/i.test(response.headers.get('content-type') || '')) throw new FeedUnavailable();
    try {
      return await response.json();
    } catch (e) {
      throw new FeedInvalid();
    }
  }

  // NOTE: env.sig is only checked for presence here. The signature itself is NOT verified in the
  // browser: the file format and the public key are not documented in this repository.
  // The checks below (release URL pinned to this repository, strict version / code / SHA-256
  // formats) limit what a tampered feed can offer, but they do not replace a signature check.
  function validate(env) {
    let data;
    try {
      data = JSON.parse(env.body);
    } catch (e) {
      throw new FeedInvalid();
    }
    const android = data && data.android;
    const v = android && android.version;
    const c = android && android.code;
    if (!env.sig || data.game !== 'world-owl-survival' || data.schema !== 2 ||
        !/^\d+\.\d+\.\d+$/.test(v) || !Number.isSafeInteger(c) || c < 1) throw new FeedInvalid();
    const root = 'https://github.com/AISTUDIOOWL/ai-studio-owl/releases/download/' +
      (beta ? 'test' : 'release') + '-' + v + '-' + c + '/';
    const files = [
      ['windows', 'WorldOwl.exe', 'Windows · EXE', 'Download direto do jogo, alternativa ao launcher.', 'Baixar EXE'],
      ['launcher', 'OWL_Launcher.exe', 'Windows · 64 bits',
        'Abra o launcher para instalar o jogo (' + Math.ceil(data.windows.bytes / 1e6) + ' MB) e receber atualizações.', 'Baixar launcher'],
      ['android', 'WorldOwl.apk', 'Android', 'Abra o APK no celular e confirme a instalação. Prefira uma conexão Wi-Fi.', 'Baixar APK']
    ];
    for (const f of files) {
      const x = data[f[0]];
      if (!x || x.url !== root + f[1] || x.code !== c || x.version !== v ||
          !Number.isSafeInteger(x.bytes) || x.bytes < 1 || !/^[a-f0-9]{64}$/.test(x.sha256)) throw new FeedInvalid();
    }
    return { data: data, files: files, version: v };
  }

  function render(result) {
    const cards = document.createDocumentFragment();
    for (const f of result.files) {
      const x = result.data[f[0]];
      const card = document.createElement('article');
      card.innerHTML = '<h2></h2><p></p><a rel="noopener"></a><details><summary>Ver SHA-256</summary><code></code></details>';
      card.querySelector('h2').textContent = f[2];
      card.querySelector('p').textContent = f[3];
      card.querySelector('code').textContent = x.sha256;
      const a = card.querySelector('a');
      a.href = x.url;
      a.textContent = f[4] + ' · ' + Math.ceil(x.bytes / 1e6) + ' MB';
      cards.append(card);
    }
    status.textContent = (beta ? 'Build de teste · ' : 'Versão ') + result.version + ' · ' + result.data.android.notes;
    grid.replaceChildren(cards);
  }

  function fail(error) {
    if (error instanceof FeedUnavailable && !beta) {
      status.textContent = 'O canal oficial (GOLD) ainda não foi publicado. / The official (GOLD) channel is not published yet. ';
      const link = document.createElement('a');
      link.href = '/downloads.html?channel=test';
      link.textContent = 'Baixar o build de teste / Get the test build';
      status.append(link);
    } else if (error instanceof FeedInvalid) {
      status.textContent = 'Os dados de download não passaram na validação, então nenhum arquivo é oferecido. Tente novamente mais tarde. / The download data failed validation, so no files are offered. Please try again later.';
    } else {
      status.textContent = 'Downloads indisponíveis no momento. Tente novamente mais tarde. / Downloads are unavailable right now. Please try again later.';
    }
  }

  loadFeed().then(validate).then(render).catch(fail);
})();
