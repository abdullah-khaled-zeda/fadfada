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
    b.style.cssText = 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:60;' +
      'font:inherit;font-size:14px;padding:10px 18px;border-radius:999px;border:1px solid #3d6b5f;' +
      'background:#3d6b5f;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,.16)';
    b.onclick = function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; b.remove(); });
    };
    document.body.appendChild(b);
  }
  window.__install = function () { if (deferred) { deferred.prompt(); return true; } return false; };
})();
