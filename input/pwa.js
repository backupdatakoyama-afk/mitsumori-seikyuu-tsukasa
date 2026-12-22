(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 let deferredPrompt=null,registration=null,applying=false;
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const tools=document.querySelector('.ui-tools-menu');
 const install=document.createElement('button');install.id='pwa-install';install.type='button';install.className='ui-button';install.textContent='アプリとしてインストール';install.hidden=standalone();tools.append(install);
 const update=document.createElement('button');update.id='pwa-update';update.type='button';update.className='ui-button';update.textContent='アプリを更新';update.hidden=true;tools.append(update);
 const overlay=document.createElement('div');overlay.id='pwa-install-dialog';overlay.className='app-overlay no-print hidden';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','pwa-install-title');overlay.innerHTML='<div class="app-panel"><h2 id="pwa-install-title">アプリのインストール</h2><p>Android・PC：ChromeやEdgeのアドレス欄のインストールアイコン、またはブラウザーのメニューから「インストール」を選びます。</p><p>iPhone・iPad：Safariで公開URLを開き、共有メニューの「ホーム画面に追加」から追加します。「Webアプリとして開く」がある場合はオンにします。</p><p>HTMLファイルを直接開く場合は、ブラウザー画面で利用できます。PWAとして追加する場合は、HTTPSで公開したURLを開いてください。</p><p id="pwa-offline-status" role="status">オフライン対応を確認しています。</p><button id="pwa-install-close" type="button" class="ui-button">閉じる</button></div>';document.body.append(overlay);window.registerAppDialog?.(overlay);
 const status=message=>{$('pwa-offline-status').textContent=message;};
 $('pwa-install-close').onclick=()=>{overlay.classList.add('hidden');$('ui-tools').querySelector('summary').focus();};
 install.onclick=async()=>{if(deferredPrompt){const prompt=deferredPrompt;deferredPrompt=null;await prompt.prompt();const result=await prompt.userChoice;if(result.outcome==='accepted')install.hidden=true;}else{overlay.classList.remove('hidden');$('pwa-install-close').focus();}};
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredPrompt=event;install.hidden=standalone();});
 window.addEventListener('appinstalled',()=>{deferredPrompt=null;install.hidden=true;});
 function pending(){if(registration?.waiting)update.hidden=false;}
 update.onclick=async()=>{
  if(!registration?.waiting)return;
  if(typeof fileBusy!=='undefined'&&fileBusy){showToast('ファイル処理の完了後に更新してください。','info');return;}
  if(!await window.AppRecovery?.saveNow()){showToast('アプリ内保存を確認できなかったため、更新を中止しました。PDFバックアップを作成してください。','error');return;}
  applying=true;update.disabled=true;registration.waiting.postMessage({type:'SKIP_WAITING'});
 };
 if(!('serviceWorker'in navigator)||!/^https?:$/.test(location.protocol)){status('PWAとして使う場合は、HTTPSの公開URLから開いてください。');return;}
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(applying)location.reload();});
 (async()=>{
  try{
   registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});pending();
   registration.addEventListener('updatefound',()=>{const worker=registration.installing;if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='installed')pending();});});
   await navigator.serviceWorker.ready;status('オフラインで利用できます。入力データはこの端末内に保存します。');
   void registration.update().catch(()=>{});
  }catch(error){status('オフライン準備を完了できませんでした。通信状態と端末の空き容量を確認して、公開URLを開き直してください。');}
 })();
})();
