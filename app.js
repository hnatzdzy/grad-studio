// Progressive enhancement only: every page shows all its content and works without this file.
// It adds the dropping-in and drag-and-drop of the yearbook polaroids on index.html.
(function () {
  var pile = document.querySelector('.polaroids');
  if (!pile) return;
  document.documentElement.classList.add('js');

  var photos = Array.prototype.slice.call(pile.querySelectorAll('img'));
  photos.forEach(function (photo, i) { photo.style.setProperty('--i', i); });

  function drop() { pile.classList.add('dropped'); }
  if ('IntersectionObserver' in window) {
    var watcher = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { drop(); watcher.disconnect(); }
    }, { threshold: 0.3 });
    watcher.observe(pile);
  } else {
    drop();
  }

  if (!window.matchMedia('(pointer: fine)').matches) return;
  var hint = document.querySelector('.drag-hint');
  if (hint) hint.hidden = false;

  var section = pile.closest('section');
  var top = 1;
  photos.forEach(function (photo) {
    var startX, startY, baseX, baseY;
    photo.addEventListener('dragstart', function (event) { event.preventDefault(); });
    photo.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      photo.setPointerCapture(event.pointerId);
      photo.classList.add('dragging');
      photo.style.zIndex = ++top;
      startX = event.clientX; startY = event.clientY;
      baseX = parseFloat(photo.style.getPropertyValue('--x')) || 0;
      baseY = parseFloat(photo.style.getPropertyValue('--y')) || 0;
    });
    photo.addEventListener('pointermove', function (event) {
      if (!photo.classList.contains('dragging')) return;
      var x = baseX + event.clientX - startX;
      var y = baseY + event.clientY - startY;
      photo.style.setProperty('--x', x + 'px');
      photo.style.setProperty('--y', y + 'px');
      // keep the photo inside the window sideways and inside its section vertically
      var box = photo.getBoundingClientRect();
      var area = section.getBoundingClientRect();
      var width = document.documentElement.clientWidth;
      if (box.left < 0) x -= box.left;
      if (box.right > width) x -= box.right - width;
      if (box.top < area.top) y += area.top - box.top;
      if (box.bottom > area.bottom) y -= box.bottom - area.bottom;
      photo.style.setProperty('--x', x + 'px');
      photo.style.setProperty('--y', y + 'px');
    });
    function release() { photo.classList.remove('dragging'); }
    photo.addEventListener('pointerup', release);
    photo.addEventListener('pointercancel', release);
  });
})();
