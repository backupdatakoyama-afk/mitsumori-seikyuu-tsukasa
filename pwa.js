/* Install UI and updates. Document data remains under the existing app's recovery APIs. */
(() => {
  'use strict';
  let promptEvent = null, registration = null, offlineReady = false, updating = false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const secure = location.protocol === 'https:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const style = document.createElement('style');
  style.textContent = '#pwa-info{width:min(92vw,520px);max-height:85vh;overflow:auto;border:1px solid #cbd5e1;border-radius:18px;padding:24px;color:#0f172a;background:white;box-shadow:0 20px 65px #0f172a40}#pwa-info::backdrop{background:#0f172a88}#pwa-info h2{font-size:19px;font-weight:700;margin:0 0 14px}#pwa-info p{font-size:14px;line-height:1.9;margin:10px 0}#pwa-info .pwa-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}#pwa-info button{min-height:44px;border:1px solid #cbd5e1;border-radius:10px;padding:8px 14px;font:inherit}#pwa-install,#pwa-update{background:#1d4ed8;color:white}#pwa-status{color:#475569}#pwa-info [hidden]{display:none!important}';
  document.head.append(style);
  const dialog = document.createElement('dialog'); dialog.id = 'pwa-info'; dialog.setAttribute('aria-labelledby','pwa-title');
  dialog.innerHTML = '<h2 id="pwa-title">インストール・アプリ情報</h2><p id="pwa-status" role="status" aria-live="polite"></p><p id="pwa-help"></p><p>入力データはこの端末に一時保存します。端末間での受け渡しは、全データバックアップPDFの保存・追加読込を使ってください。</p><p id="pwa-update-help" hidden>最新版を使う前に、大切なデータは全データバックアップPDFでも保存してください。切り替え時に画面を再読み込みします。</p><div class="pwa-actions"><button id="pwa-install" type="button" hidden>この端末にインストール</button><button id="pwa-update" type="button" hidden>最新版に切り替える</button><button id="pwa-close" type="button">閉じる</button></div>';
  document.body.append(dialog);
  const $ = id => document.getElementById(id);
  function refresh() {
    $('pwa-install').hidden = !promptEvent || standalone() || !secure;
    $('pwa-update').hidden = !registration?.waiting;
    $('pwa-update-help').hidden = !registration?.waiting;
    $('pwa-status').textContent = !secure ? 'インストールには、公開したHTTPSのURLから開いてください。' : (standalone() ? 'アプリとして起動しています。' : 'ブラウザーで開いています。') + (offlineReady ? ' オフライン起動の準備済みです。' : ' オフライン起動の準備中です。');
    $('pwa-help').textContent = standalone() ? '次回からもホーム画面・デスクトップのアイコンで開けます。' : ios ? 'Safariで開き、「共有」→「ホーム画面に追加」を選びます。「Webアプリとして開く」が表示される場合はオンにして追加してください。' : 'AndroidはChromeのメニューから「アプリをインストール」または「ホーム画面に追加」。PCはChrome・Edgeのアドレス欄のインストールアイコン、またはメニューからインストールしてください。';
  }
  const button = document.createElement('button'); button.type = 'button'; button.className = 'ui-button'; button.id = 'pwa-info-open'; button.textContent = 'インストール・アプリ情報';
  button.addEventListener('click', () => {refresh(); dialog.showModal();});
  (document.querySelector('.ui-tools-menu') || document.querySelector('.file-toolbar') || document.body).append(button);
  $('pwa-close').addEventListener('click', () => dialog.close());
  $('pwa-install').addEventListener('click', async () => {
    const event = promptEvent; if(!event) return;
    promptEvent = null; refresh();
    try {await event.prompt(); await event.userChoice;} catch { /* Browser menu remains available. */ }
    refresh();
  });
  window.addEventListener('beforeinstallprompt', event => {event.preventDefault(); promptEvent = event; refresh();});
  window.addEventListener('appinstalled', () => {promptEvent = null; refresh();});
  $('pwa-update').addEventListener('click', async () => {
    if(!registration?.waiting || updating) return;
    $('pwa-update').disabled = true;
    try {
      if(window.AppRecovery?.saveNow && !await AppRecovery.saveNow()) {
        $('pwa-status').textContent = '一時保存できませんでした。全データバックアップPDFを保存してから、画面を閉じて再起動してください。';
        return;
      }
      updating = true; registration.waiting.postMessage({type:'ACTIVATE_UPDATE'});
    } catch {
      updating = false; $('pwa-status').textContent = '更新できませんでした。オンラインで再度お試しください。';
    } finally {if(!updating) $('pwa-update').disabled = false;}
  });
  if('serviceWorker' in navigator && secure) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {if(updating) location.reload();});
    window.addEventListener('load', async () => {
      try {
        registration = await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
        await navigator.serviceWorker.ready; offlineReady = true; refresh();
        const watch = () => {const worker = registration.installing; worker?.addEventListener('statechange', () => {if(worker.state === 'installed') refresh();});};
        registration.addEventListener('updatefound',watch);watch();refresh();
        document.addEventListener('visibilitychange', () => {if(document.visibilityState==='visible' && navigator.onLine) registration.update().catch(()=>{});});
      } catch { $('pwa-status').textContent = 'オフライン起動を準備できませんでした。通信状態を確認して再度開いてください。'; }
    });
  }
  refresh();
})();
