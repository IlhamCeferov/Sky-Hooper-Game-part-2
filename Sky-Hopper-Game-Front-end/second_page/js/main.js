(function (ns) {
  function boot() {
    if (typeof ns.createApp === 'function') {
      ns.createApp();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})((window.SkyHooper = window.SkyHooper || {}));
