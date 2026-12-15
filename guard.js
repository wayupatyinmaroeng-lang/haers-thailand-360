(function () {
  function stopEvent(e) {
    if (!e) return false;
    e.preventDefault();
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
    return false;
  }

  document.addEventListener('contextmenu', stopEvent, true);

  document.addEventListener('keydown', function (e) {
    var key = String(e.key || '').toUpperCase();
    var code = e.keyCode || e.which || 0;
    var ctrlOrMeta = !!(e.ctrlKey || e.metaKey);

    if (key === 'F12' || code === 123) {
      return stopEvent(e);
    }
    if (ctrlOrMeta && e.shiftKey && (key === 'I' || key === 'J' || key === 'C' || key === 'K' || code === 73 || code === 74 || code === 67 || code === 75)) {
      return stopEvent(e);
    }
    if (e.metaKey && e.altKey && (key === 'I' || key === 'J' || key === 'C' || key === 'U')) {
      return stopEvent(e);
    }
    if (ctrlOrMeta && !e.shiftKey && !e.altKey && (key === 'U' || key === 'S' || code === 85 || code === 83)) {
      return stopEvent(e);
    }
  }, true);

  document.addEventListener('dragstart', function (e) {
    var tag = e.target && e.target.tagName;
    if (tag === 'IMG' || tag === 'SVG' || tag === 'A') {
      return stopEvent(e);
    }
  }, true);
})();
