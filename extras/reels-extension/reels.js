(() => {
  const ms = navigator.mediaSession;
  const set = ms.setActionHandler.bind(ms);
  const isReel = () => location.hostname.endsWith('tiktok.com') || /^\/(shorts|reels?)(\/|$)/.test(location.pathname);

  const step = (dir) => {
    // YouTube Shorts reuses one player, so its own arrows have to be pressed
    const arrow = document.querySelector(`#navigation-button-${dir > 0 ? 'down' : 'up'} button`);
    if (arrow) return arrow.click();
    const videos = [...document.querySelectorAll('video')];
    // smooth scrolling does not progress while the tab is hidden
    videos[videos.indexOf(currentVideo()) + dir]?.scrollIntoView({
      behavior: document.hidden ? 'instant' : 'smooth',
      block: 'center',
    });
  };

  const currentVideo = () => {
    const visible = (v) => {
      const r = v.getBoundingClientRect();
      return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    };
    return [...document.querySelectorAll('video')].reduce((best, v) => (!best || visible(v) > visible(best) ? v : best), null);
  };

  // Facebook and Instagram publish no title or artwork: take them from the reel on screen
  let mine = null, shown = '';
  const describe = () => {
    if (location.hostname.endsWith('youtube.com') || (ms.metadata && ms.metadata !== mine)) return;
    const video = currentVideo();
    if (!video) return;
    let box = video, text = '';
    for (let i = 0; i < 12 && !text && box.parentElement; i++) {
      box = box.parentElement;
      if (box.getBoundingClientRect().height > innerHeight * 1.2) break;
      const t = (box.innerText || '').trim();
      if (t.length > 5 && /\p{L}{3}/u.test(t)) text = t;
    }
    const lines = text.split('\n')
      .map((l) => l.replace(/﻿|(…|\.\.\.)\s*(Ver más|See more|more|más)$/g, '').trim())
      .filter((l) => l.length > 1 && !/^(seguir|follow|siguiendo|following)$|audio original|original audio/i.test(l));
    const artist = lines[0] || location.hostname.replace('www.', '');
    // the caption is the longest line that is neither a label nor the song credit
    const title = lines.slice(1)
      .filter((l) => !/ · |contenido generado|generated with ai|publicidad|sponsored/i.test(l))
      .sort((a, b) => b.length - a.length)[0] || artist;
    const ready = video.readyState >= 2;
    const key = [video.currentSrc, artist, title, ready].join('|');
    if (key === shown && ms.metadata === mine) return;
    let art = video.poster;
    if (ready && video.videoWidth) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = Math.round((256 * video.videoHeight) / video.videoWidth);
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        art = canvas.toDataURL('image/jpeg', 0.8);
      } catch (_) { /* cross-origin video: keep the poster */ }
    }
    shown = key;
    mine = new MediaMetadata({ title, artist, artwork: art ? [{ src: art }] : [] });
    ms.metadata = mine;
  };

  const ours = { nexttrack: () => step(1), previoustrack: () => step(-1) };
  const site = { nexttrack: null, previoustrack: null };
  ms.setActionHandler = (action, handler) => {
    if (!(action in ours)) return set(action, handler);
    site[action] = handler;
    set(action, isReel() ? ours[action] : handler);
  };

  // Facebook and Instagram open reels muted. Sound is turned on once per page, so muting again is respected.
  // Chrome allows it only after a click or key press on the page; before that it would pause the video.
  let sounded = false;
  const unmute = () => {
    const video = currentVideo();
    if (sounded || !video || !navigator.userActivation?.hasBeenActive) return;
    if (!video.muted) { sounded = true; return; }
    const button = document
      .querySelector('[aria-label="Reactivar"], [aria-label="Unmute"], [aria-label="El audio está silenciado"], [aria-label="Audio is muted"]')
      ?.closest('button, [role="button"]');
    if (!button) return;
    button.click();
    sounded = true;
    // on Instagram the same click leaves the video paused
    setTimeout(() => {
      if (video.paused) video.play().catch(() => { video.muted = true; video.play(); });
    }, 600);
  };

  // these sites change URL without reloading; outside reels, give the site its own handlers back
  let was = false;
  const sync = () => {
    const now = isReel();
    if (now || was) for (const a in ours) set(a, now ? ours[a] : site[a]);
    was = now;
    if (now) { unmute(); describe(); }
    else if (mine && ms.metadata === mine) ms.metadata = null;
  };
  setInterval(sync, 1000);
  sync();
})();
