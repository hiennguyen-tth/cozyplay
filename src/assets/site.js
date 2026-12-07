// (old domain marker for the Cloudflare build step: cozyplay.pages.dev)
// CozyPlay portal: reveal-on-scroll, daily countdown, click-to-play iframe, fullscreen.
(() => {
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 }) : null;
  document.querySelectorAll('.reveal').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));

  const cd = document.querySelector('[data-countdown] b');
  if (cd) {
    const tick = () => {
      const now = new Date();
      const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
      let s = Math.max(0, Math.floor((next - now.getTime()) / 1000));
      const h = String(Math.floor(s / 3600)).padStart(2, '0'); s %= 3600;
      cd.textContent = `${h}:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    };
    tick(); setInterval(tick, 1000);
  }

  const stage = document.getElementById('stage');
  if (stage) {
    const play = () => {
      if (stage.classList.contains('playing')) return;
      const f = document.createElement('iframe');
      f.src = stage.dataset.src;
      f.title = document.querySelector('h1')?.textContent || 'Game';
      f.allow = 'autoplay; fullscreen; microphone; gamepad; accelerometer; gyroscope; clipboard-write; web-share';
      f.setAttribute('allowfullscreen', '');
      stage.appendChild(f);
      stage.classList.add('playing');
      setTimeout(() => f.focus(), 300);
    };
    document.getElementById('playbtn')?.addEventListener('click', play);
    if (location.hash === '#daily' || location.hash === '#play') {
      stage.scrollIntoView({ block: 'center' });
    }
    document.getElementById('fs')?.addEventListener('click', () => {
      play();
      const el = stage;
      (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
    });
  }
})();
