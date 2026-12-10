(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
  var deferred = null;
  window.__installReady = false;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    window.__installReady = true;
    showBtn();
  });
  window.addEventListener('appinstalled', function () {
    window.__installReady = false;
    var b = document.getElementById('installBtn');
    if (b) b.remove();
  });
  function showBtn() {
    if (document.getElementById('installBtn')) return;
    var b = document.createElement('button');
    b.id = 'installBtn';
    b.type = 'button';
    b.textContent = 'ثبت التطبيق';
    b.style.cssText = 'display:block;width:100%;margin:12px 0 0;' +
      'font:inherit;font-size:16px;font-weight:600;padding:13px 18px;border-radius:16px;border:1px solid #3d6b5f;' +
      'background:#fff;color:#3d6b5f';
    b.onclick = function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; b.remove(); });
    };
    var go = document.getElementById('go');
    if (go && go.parentNode) go.parentNode.insertBefore(b, go.nextSibling);
    else document.body.appendChild(b);
  }
  window.__install = function () { if (deferred) { deferred.prompt(); return true; } return false; };
})();
