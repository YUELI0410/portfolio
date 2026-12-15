// The links open the full photos even when the browser has no dialog support.
(() => {
  const navigation = document.querySelectorAll('.mast nav a');
  function updateNavigation() {
    for (const link of navigation) {
      if (location.hash === link.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('hashchange', updateNavigation);
  updateNavigation();

  const viewer = document.getElementById('viewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;
  const links = Array.from(document.querySelectorAll('#photoList a'));
  const photo = new Image();
  const position = document.getElementById('position');
  viewer.querySelector('.stage').append(photo);
  let current = 0;

  function show(index) {
    current = (index + links.length) % links.length;
    const item = links[current];
    photo.alt = item.querySelector('img').alt;
    photo.src = item.href;
    position.textContent = (current + 1) + ' of ' + links.length;
  }

  links.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      show(index);
      viewer.showModal();
      document.documentElement.classList.add('viewing');
    });
  });

  document.getElementById('prev').onclick = () => show(current - 1);
  document.getElementById('next').onclick = () => show(current + 1);
  document.getElementById('closeViewer').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    document.documentElement.classList.remove('viewing');
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') show(current + 1);
    if (event.key === 'ArrowLeft') show(current - 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });

  let start = null;
  photo.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  photo.addEventListener('touchend', event => {
    if (!start || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 55 && Math.abs(dy) < Math.abs(dx) / 2 && !(window.visualViewport?.scale > 1)) {
      show(current + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
})();
