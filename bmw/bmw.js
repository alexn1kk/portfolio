/* BMW i5 case study: scene players, full film player, ambient flat edit.
   Scroll reveal, lightbox and YouTube embed come from ../assets/js/case-player.js */
(function () {
  'use strict';

  const small = window.matchMedia('(max-width: 720px)').matches;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FPS = small ? 25 : 50;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function load(video, data) {
    if (video.src) return;
    video.src = small ? data.srcMobile : data.src;
    video.preload = 'auto';
    video.load();
  }

  function play(video) {
    const p = video.play();
    if (p) p.catch(() => {});
  }

  // Calls onNear once when the element approaches, onSeen on every visibility change
  function watch(el, onNear, onSeen) {
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      onNear();
    }, { rootMargin: '80% 0px' });
    near.observe(el);
    new IntersectionObserver((entries) => {
      onSeen(entries[entries.length - 1].isIntersecting);
    }, { threshold: 0.45 }).observe(el);
  }

  // Pointer dragging on a position line, reports a 0..1 ratio
  function bindLine(line, onRatio) {
    let active = false;
    const report = (e) => {
      const r = line.getBoundingClientRect();
      onRatio(clamp((e.clientX - r.left) / r.width, 0, 1));
    };
    line.addEventListener('pointerdown', (e) => {
      active = true;
      line.setPointerCapture(e.pointerId);
      report(e);
    });
    line.addEventListener('pointermove', (e) => active && report(e));
    ['pointerup', 'pointercancel'].forEach((t) => line.addEventListener(t, () => { active = false; }));
  }

  // Runs draw every frame while the video plays, and after each seek
  function follow(video, draw) {
    const loop = () => {
      draw();
      if (!video.paused) requestAnimationFrame(loop);
    };
    video.addEventListener('play', loop);
    ['pause', 'seeked', 'loadedmetadata'].forEach((t) => video.addEventListener(t, draw));
  }

  function initScene(scene) {
    const stage = scene.querySelector('[data-stage]');
    const video = stage.querySelector('video');
    const start = parseFloat(scene.dataset.start);

    stage.after(document.getElementById('scene-controls').content.cloneNode(true));
    const line = scene.querySelector('[data-line]');
    const head = scene.querySelector('[data-head]');
    const time = scene.querySelector('[data-time]');
    const toggleBtn = scene.querySelector('[data-toggle]');
    const viewBtns = scene.querySelectorAll('[data-view]');

    let visible = false;
    let wantsPlay = !calm;

    const frames = () => Math.max(1, Math.round((video.duration || 1) * FPS));
    const frame = () => clamp(Math.floor(video.currentTime * FPS + 0.01), 0, frames() - 1);
    const seek = (f) => { video.currentTime = (clamp(f, 0, frames() - 1) + 0.5) / FPS; };

    function draw() {
      if (!video.duration) return;
      const f = frame();
      head.style.left = `${(f / Math.max(1, frames() - 1)) * 100}%`;
      time.textContent = `Film ${clock(start + video.currentTime)}, frame ${f + 1} of ${frames()}`;
      line.setAttribute('aria-valuemax', frames());
      line.setAttribute('aria-valuenow', f + 1);
    }

    function setView(view) {
      scene.dataset.view = view;
      viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
      sync();
    }

    function sync() {
      const run = visible && wantsPlay && scene.dataset.view === 'motion';
      if (run) play(video);
      else video.pause();
      toggleBtn.textContent = wantsPlay && scene.dataset.view === 'motion' ? 'Pause' : 'Play';
    }

    function toggle() {
      load(video, scene.dataset);
      wantsPlay = scene.dataset.view === 'still' ? true : !wantsPlay;
      setView('motion');
    }

    function goTo(f) {
      load(video, scene.dataset);
      wantsPlay = false;
      setView('motion');
      if (video.readyState) seek(f);
      else video.addEventListener('loadedmetadata', () => seek(f), { once: true });
    }

    video.addEventListener('loadeddata', () => scene.classList.add('has-frame'));
    follow(video, draw);
    bindLine(line, (r) => goTo(Math.round(r * (frames() - 1))));
    toggleBtn.addEventListener('click', toggle);
    // In still view a click on the picture opens it full size instead
    stage.addEventListener('click', () => { if (scene.dataset.view !== 'still') toggle(); });
    viewBtns.forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.view === 'motion') wantsPlay = true;
      setView(b.dataset.view);
    }));
    scene.querySelectorAll('[data-step]').forEach((b) => {
      b.addEventListener('click', () => goTo(frame() + Number(b.dataset.step)));
    });
    [stage, line].forEach((el) => el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') goTo(frame() - 1);
      else if (e.key === 'ArrowRight') goTo(frame() + 1);
      else if (e.key === ' ') toggle();
      else return;
      e.preventDefault();
    }));

    // Without autoplay the still is the better first impression
    setView(calm ? 'still' : 'motion');
    watch(stage, () => load(video, scene.dataset), (v) => { visible = v; sync(); });
  }

  // Header loop. It starts on the poster frame, so the picture carries straight on into motion
  function initStreet(root) {
    const video = root.querySelector('video');
    const btn = root.querySelector('[data-pause]');
    let visible = true;
    let wantsPlay = !calm;

    const sync = () => {
      if (visible && wantsPlay) play(video);
      else video.pause();
      btn.textContent = wantsPlay ? 'Pause' : 'Play';
    };
    video.addEventListener('loadedmetadata', () => { video.currentTime = parseFloat(root.dataset.offset); }, { once: true });
    video.addEventListener('playing', () => root.classList.add('is-moving'), { once: true });
    btn.addEventListener('click', () => {
      load(video, video.dataset);
      wantsPlay = !wantsPlay;
      sync();
    });
    if (!calm) load(video, video.dataset);
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }, { threshold: 0.15 }).observe(root);
  }

  // All sound starts muted. The slider and the button always show the same state
  function bindVolume(video, btn, slider) {
    let level = 0.6;
    video.muted = true;
    video.volume = level;
    // iPhones ignore volume set by a page, there the hardware keys do it
    if (Math.abs(video.volume - level) > 0.01) slider.hidden = true;

    const draw = () => {
      const shown = video.muted ? 0 : Math.round(video.volume * 100);
      btn.textContent = video.muted ? 'Unmute' : 'Mute';
      slider.value = shown;
      slider.style.setProperty('--level', `${shown}%`);
      slider.setAttribute('aria-valuetext', video.muted ? 'Muted' : `${shown}%`);
    };
    btn.addEventListener('click', () => {
      if (video.muted) video.volume = level;
      video.muted = !video.muted;
    });
    slider.addEventListener('input', () => {
      const v = Number(slider.value) / 100;
      if (v > 0) {
        level = v;
        video.volume = v;
      }
      video.muted = v === 0;
      draw();
    });
    video.addEventListener('volumechange', draw);
    draw();
  }

  function initFilm(root) {
    const stage = root.querySelector('[data-stage]');
    const video = stage.querySelector('video');
    const controls = root.querySelector('[data-controls]');
    if (!video) { // replaced by a YouTube player
      controls.hidden = true;
      return;
    }
    const line = root.querySelector('[data-line]');
    const head = root.querySelector('[data-head]');
    const time = root.querySelector('[data-time]');
    const toggleBtn = root.querySelector('[data-toggle]');
    const LENGTH = 57.44;

    function draw() {
      head.style.left = `${(video.currentTime / LENGTH) * 100}%`;
      time.textContent = `${clock(video.currentTime)} / ${clock(LENGTH)}`;
      line.setAttribute('aria-valuenow', Math.round(video.currentTime));
      toggleBtn.textContent = video.paused ? 'Play' : 'Pause';
    }

    function begin() {
      load(video, video.dataset);
      root.closest('.film').classList.add('is-started');
    }

    function toggle() {
      begin();
      if (video.paused) play(video);
      else video.pause();
    }

    function seek(t) {
      begin();
      const apply = () => { video.currentTime = clamp(t, 0, LENGTH - 0.05); };
      if (video.readyState) apply();
      else video.addEventListener('loadedmetadata', apply, { once: true });
    }

    follow(video, draw);
    bindVolume(video, root.querySelector('[data-sound]'), root.querySelector('[data-volume]'));
    stage.addEventListener('click', toggle);
    toggleBtn.addEventListener('click', toggle);
    root.querySelector('[data-full]').addEventListener('click', () => {
      begin();
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    });
    root.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => {
      seek(parseFloat(b.dataset.jump));
      play(video);
    }));
    bindLine(line, (r) => seek(r * LENGTH));
    [stage, line].forEach((el) => el.addEventListener('keydown', (e) => {
      if (e.target !== el) return;
      if (e.key === ' ') toggle();
      else if (e.key === 'ArrowLeft') seek(video.currentTime - 5);
      else if (e.key === 'ArrowRight') seek(video.currentTime + 5);
      else return;
      e.preventDefault();
    }));

    // Never leave sound playing off screen
    new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting && !document.fullscreenElement) video.pause();
    }).observe(stage);
  }

  function initAmbient(video) {
    watch(video, () => load(video, video.dataset), (v) => {
      if (v && !calm) play(video);
      else video.pause();
    });
    if (calm) video.controls = true;
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-street]').forEach(initStreet);
    document.querySelectorAll('[data-scene]').forEach(initScene);
    document.querySelectorAll('[data-film]').forEach(initFilm);
    document.querySelectorAll('[data-ambient]').forEach(initAmbient);
  });
})();
