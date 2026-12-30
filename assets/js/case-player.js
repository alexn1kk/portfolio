/* ==========================================================================
   CGI CASE STUDY INTERACTIVE ENGINE
   1. Scroll Reveal Choreography (IntersectionObserver)
   2. In-Context Choreographed Impact Study Player (120fps QHD / 60fps mobile)
   3. Full Animation Breakdown + Juxtapose Dual-Video Comparison Slider
   4. Optional Unlisted YouTube Embed Support
   5. Pure-Black Darkroom Lightbox
   ========================================================================== */

(function () {
  'use strict';

  const pad = (n, width) => String(n).padStart(width, '0');
  const isMobileViewport = () => window.matchMedia('(max-width: 720px)').matches;

  function formatTimecode(frame, fps) {
    const clamped = Math.max(0, frame);
    const secs = Math.floor(clamped / fps);
    const remFrames = clamped % fps;
    return `${pad(secs, 2)}:${pad(remFrames, fps >= 100 ? 3 : 2)}`;
  }

  /* ------------------------------------------------------------------------
     1. Scroll Reveal Choreography
     ------------------------------------------------------------------------ */
  function initReveals() {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     2. Responsive Mobile Video Source Adaptation
     ------------------------------------------------------------------------ */
  function adaptVideoSources(video) {
    if (!video) return false;
    const mobileSrc = video.dataset.mobileMp4;
    if (mobileSrc && isMobileViewport()) {
      video.innerHTML = '';
      video.src = mobileSrc;
      video.load();
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------------
     3. Reusable Precision Scrubber Binding
     ------------------------------------------------------------------------ */
  function bindScrubber(scrubberEl, getTotalFrames, onScrubFrame) {
    let dragging = false;

    const frameFromEvent = (clientX) => {
      const total = getTotalFrames();
      const rect = scrubberEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      return Math.round(ratio * (total - 1));
    };

    scrubberEl.addEventListener('pointerdown', (e) => {
      dragging = true;
      scrubberEl.classList.add('is-dragging');
      scrubberEl.setPointerCapture(e.pointerId);
      onScrubFrame(frameFromEvent(e.clientX), true);
    });

    scrubberEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      onScrubFrame(frameFromEvent(e.clientX), true);
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      scrubberEl.classList.remove('is-dragging');
      try {
        scrubberEl.releasePointerCapture(e.pointerId);
      } catch (_) {}
    };

    scrubberEl.addEventListener('pointerup', endDrag);
    scrubberEl.addEventListener('pointercancel', endDrag);
  }

  /* ------------------------------------------------------------------------
     4. IN CONTEXT — Choreographed Impact Study Player
        Supports 2560x1440 @ 120fps (85 frames) on desktop -> 0.25x = silky 30fps!
        Automatically adapts to 1280x720 @ 60fps (43 frames) on mobile.
     ------------------------------------------------------------------------ */
  function initImpactStudyPlayer(root) {
    if (!root) return;

    const video = root.querySelector('video');
    const usedMobile = adaptVideoSources(video);

    const viewport = root.querySelector('.stage__viewport');
    const hud = root.querySelector('[data-hud]');
    const hudText = root.querySelector('[data-hud-text]');
    const scrubber = root.querySelector('[data-scrubber]');
    const fill = root.querySelector('[data-fill]');
    const head = root.querySelector('[data-head]');
    const ticksHost = root.querySelector('[data-ticks]');
    const frameOut = root.querySelector('[data-frame-out]');
    const specOut = root.querySelector('[data-spec-out]');
    const playBtn = root.querySelector('[data-action="toggle"]');
    const prevBtn = root.querySelector('[data-action="prev"]');
    const nextBtn = root.querySelector('[data-action="next"]');
    const modeBtns = root.querySelectorAll('[data-study-mode]');
    const cueBtns = root.querySelectorAll('[data-cue-ratio]');

    const fps = Number(usedMobile ? (root.dataset.mobileFps || 60) : (root.dataset.fps || 120));
    const totalFrames = Number(usedMobile ? (root.dataset.mobileFrames || 43) : (root.dataset.frames || 85));
    const slowRate = Number(root.dataset.slowRate || 0.25);
    const freezeRatio = Number(root.dataset.freezeRatio || 0.71);
    const freezeFrame = Math.min(totalFrames - 1, Math.round(freezeRatio * (totalFrames - 1)));
    const beatRatios = (root.dataset.beatRatios || '0,0.51,0.71').split(',').map(Number);
    const beatFrames = beatRatios.map((r) => Math.round(r * (totalFrames - 1)));

    if (specOut && usedMobile) {
      specOut.textContent = '1280 × 720 · 60 FPS · LIVE FACADE';
    }

    // Populate clean tick marks (every 4 frames on 85f or every 2 frames on 43f, plus beat markers)
    if (ticksHost) {
      const step = totalFrames > 50 ? 4 : 2;
      for (let i = 0; i < totalFrames; i += step) {
        if (beatFrames.includes(i)) continue;
        const tick = document.createElement('span');
        tick.className = 'scrubber__tick';
        tick.style.left = `${(i / (totalFrames - 1)) * 100}%`;
        ticksHost.appendChild(tick);
      }
      beatFrames.forEach((bf) => {
        const tick = document.createElement('span');
        tick.className = 'scrubber__tick scrubber__tick--beat';
        tick.style.left = `${(bf / (totalFrames - 1)) * 100}%`;
        ticksHost.appendChild(tick);
      });
    }

    // Update cue button frame labels dynamically for 85f / 43f
    cueBtns.forEach((btn) => {
      const r = Number(btn.dataset.cueRatio);
      const fIdx = Math.round(r * (totalFrames - 1));
      btn.dataset.computedFrame = String(fIdx);
      const labelName = btn.dataset.cueLabel || '';
      btn.textContent = `F${pad(fIdx + 1, 2)} · ${labelName}`;
    });

    let mode = 'cycle';
    let cycleStep = 0;
    let currentFrame = freezeFrame;
    let holdTimer = null;
    let rafId = null;
    let inViewport = false;
    let userPaused = false;

    function clearTimers() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function updateUI(frameIdx, hudLabel, isFrozen) {
      currentFrame = Math.max(0, Math.min(totalFrames - 1, frameIdx));
      const pct = (currentFrame / (totalFrames - 1)) * 100;
      if (fill) fill.style.width = `${pct}%`;
      if (head) head.style.left = `${pct}%`;
      if (frameOut) {
        const secs = (currentFrame / fps).toFixed(2);
        frameOut.textContent = `F ${pad(currentFrame + 1, 2)} / ${totalFrames} · ${secs}s`;
      }
      if (hudText && hudLabel) hudText.textContent = hudLabel;
      if (hud) hud.dataset.frozen = isFrozen ? 'true' : 'false';

      modeBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.studyMode === mode);
      });

      cueBtns.forEach((btn) => {
        const target = Number(btn.dataset.computedFrame);
        btn.classList.toggle('is-active', Math.abs(currentFrame - target) <= 1 && (isFrozen || video.paused));
      });

      if (playBtn) {
        const activeRunning = (!video.paused || holdTimer !== null) && mode !== 'freeze' && mode !== 'manual';
        playBtn.textContent = activeRunning ? 'Pause' : 'Play';
      }
    }

    function seekToFrame(frameIdx) {
      const clamped = Math.max(0, Math.min(totalFrames - 1, frameIdx));
      const maxDur = video.duration && Number.isFinite(video.duration) ? video.duration - 0.002 : (totalFrames / fps);
      video.currentTime = Math.min(maxDur, (clamped + 0.35) / fps);
      return clamped;
    }

    function tickLoop() {
      if (video.paused) return;
      const f = Math.min(totalFrames - 1, Math.floor(video.currentTime * fps + 0.05));
      const slowLabel = `${slowRate.toFixed(2)}× SLOW MOTION`;
      const label =
        mode === 'cycle'
          ? cycleStep === 0
            ? 'STUDY · 1.0× REAL-TIME'
            : `STUDY · ${slowLabel}`
          : mode === 'slow'
          ? `LOOP · ${slowLabel}`
          : 'LOOP · 1.0× REAL-TIME';
      updateUI(f, label, false);
      rafId = requestAnimationFrame(tickLoop);
    }

    function runCycleStep() {
      clearTimers();
      if (!inViewport || userPaused) return;

      if (cycleStep === 0) {
        video.playbackRate = 1.0;
        video.currentTime = 0;
        updateUI(0, 'STUDY · 1.0× REAL-TIME', false);
        video.play().then(tickLoop).catch(() => {});
      } else if (cycleStep === 1) {
        video.playbackRate = slowRate;
        video.currentTime = 0;
        updateUI(0, `STUDY · ${slowRate.toFixed(2)}× SLOW MOTION`, false);
        video.play().then(tickLoop).catch(() => {});
      } else {
        video.pause();
        const f = seekToFrame(freezeFrame);
        updateUI(f, `STUDY · F${pad(f + 1, 2)} IMPACT FREEZE`, true);
        holdTimer = setTimeout(() => {
          holdTimer = null;
          cycleStep = 0;
          if (mode === 'cycle' && inViewport && !userPaused) {
            runCycleStep();
          }
        }, 1650);
        updateUI(f, `STUDY · F${pad(f + 1, 2)} IMPACT FREEZE`, true);
      }
    }

    function activateMode(nextMode) {
      clearTimers();
      mode = nextMode;
      userPaused = false;

      if (mode === 'cycle') {
        cycleStep = 0;
        inViewport = true;
        runCycleStep();
      } else if (mode === 'realtime') {
        video.playbackRate = 1.0;
        video.currentTime = 0;
        video.play().then(tickLoop).catch(() => {});
      } else if (mode === 'slow') {
        video.playbackRate = slowRate;
        video.currentTime = 0;
        video.play().then(tickLoop).catch(() => {});
      } else if (mode === 'freeze') {
        video.pause();
        const f = seekToFrame(freezeFrame);
        updateUI(f, `FREEZE · F${pad(f + 1, 2)} PEAK BREACH`, true);
      }
    }

    function stepManualFrame(targetFrame) {
      clearTimers();
      userPaused = true;
      mode = 'manual';
      video.pause();
      const f = seekToFrame(targetFrame);
      updateUI(f, `FRAME STEP · F${pad(f + 1, 2)} / ${totalFrames}`, true);
    }

    video.addEventListener('ended', () => {
      clearTimers();
      if (mode === 'cycle') {
        if (cycleStep === 0) {
          holdTimer = setTimeout(() => {
            holdTimer = null;
            cycleStep = 1;
            runCycleStep();
          }, 220);
        } else if (cycleStep === 1) {
          cycleStep = 2;
          runCycleStep();
        }
      } else if (mode === 'realtime' || mode === 'slow') {
        holdTimer = setTimeout(() => {
          holdTimer = null;
          if (!userPaused && inViewport) {
            video.currentTime = 0;
            video.play().then(tickLoop).catch(() => {});
          }
        }, 260);
      } else {
        updateUI(totalFrames - 1, `END · F${totalFrames}`, true);
      }
    });

    function togglePlay() {
      const activeRunning = (!video.paused || holdTimer !== null) && mode !== 'freeze' && mode !== 'manual';
      if (activeRunning) {
        userPaused = true;
        clearTimers();
        video.pause();
        updateUI(currentFrame, `PAUSED · F${pad(currentFrame + 1, 2)}`, true);
      } else {
        userPaused = false;
        inViewport = true;
        if (mode === 'freeze' || mode === 'manual') {
          mode = 'cycle';
          cycleStep = 0;
          runCycleStep();
        } else if (mode === 'cycle') {
          runCycleStep();
        } else {
          if (currentFrame >= totalFrames - 1) video.currentTime = 0;
          video.playbackRate = mode === 'slow' ? slowRate : 1.0;
          video.play().then(tickLoop).catch(() => {});
        }
      }
    }

    if (playBtn) playBtn.addEventListener('click', togglePlay);
    if (viewport) viewport.addEventListener('click', togglePlay);
    if (prevBtn) prevBtn.addEventListener('click', () => stepManualFrame(currentFrame - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepManualFrame(currentFrame + 1));

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => activateMode(btn.dataset.studyMode));
    });

    cueBtns.forEach((btn) => {
      btn.addEventListener('click', () => stepManualFrame(Number(btn.dataset.computedFrame)));
    });

    if (scrubber) {
      bindScrubber(scrubber, () => totalFrames, (f) => stepManualFrame(f));
    }

    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepManualFrame(currentFrame - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepManualFrame(currentFrame + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    });

    const onReady = () => {
      seekToFrame(freezeFrame);
      updateUI(freezeFrame, `STUDY · 1.0× / ${slowRate.toFixed(2)}× / FREEZE`, true);
    };
    if (video.readyState >= 1) onReady();
    else video.addEventListener('loadedmetadata', onReady, { once: true });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            inViewport = entry.isIntersecting;
            if (inViewport && !userPaused && mode === 'cycle' && video.paused && !holdTimer) {
              runCycleStep();
            } else if (!inViewport) {
              clearTimers();
              video.pause();
            }
          });
        },
        { threshold: 0.35 }
      );
      io.observe(root);
    }
  }

  /* ------------------------------------------------------------------------
     5. ANIMATION BREAKDOWN — Full WIP Cinema Player + Juxtapose Split Slider
        Synchronizes 3D Viewport video (left) & Seedance Style Transfer (right)
        frame-for-frame during live playback, scrubbing, and single-frame step!
     ------------------------------------------------------------------------ */
  function initBreakdownPlayer(root) {
    if (!root) return;

    const mainVideo = root.querySelector('[data-main-video]') || root.querySelector('video');
    const compareVideo = root.querySelector('[data-compare-video]');
    adaptVideoSources(mainVideo);
    adaptVideoSources(compareVideo);

    const viewport = root.querySelector('.stage__viewport');
    const compareDivider = root.querySelector('[data-compare-divider]');
    const tagLeft = root.querySelector('[data-tag-left]');
    const tagRight = root.querySelector('[data-tag-right]');
    const splitPresetBtns = root.querySelectorAll('[data-split-preset]');

    const hudText = root.querySelector('[data-hud-text]');
    const hud = root.querySelector('[data-hud]');
    const scrubber = root.querySelector('[data-scrubber]');
    const fill = root.querySelector('[data-fill]');
    const head = root.querySelector('[data-head]');
    const ticksHost = root.querySelector('[data-ticks]');
    const frameOut = root.querySelector('[data-frame-out]');
    const playBtn = root.querySelector('[data-action="toggle"]');
    const prevBtn = root.querySelector('[data-action="prev"]');
    const nextBtn = root.querySelector('[data-action="next"]');
    const speedBtns = root.querySelectorAll('[data-speed]');
    const cueBtns = document.querySelectorAll('[data-wip-cue]');

    const fps = Number(root.dataset.fps || 30);
    const totalFrames = Number(root.dataset.frames || 332);
    const posterFrame = Number(root.dataset.posterFrame || 153);
    const beatFrames = (root.dataset.beats || '70,153,214').split(',').map(Number);

    if (ticksHost) {
      beatFrames.forEach((bf) => {
        const tick = document.createElement('span');
        tick.className = 'scrubber__tick scrubber__tick--beat';
        tick.style.left = `${(bf / (totalFrames - 1)) * 100}%`;
        ticksHost.appendChild(tick);
      });
    }

    // --- Juxtapose Split State ---
    let splitPct = 50;
    let isSliding = false;
    let pointerDownX = null;
    let didDragViewport = false;

    function setSplit(pct) {
      splitPct = Math.max(0, Math.min(100, pct));
      if (viewport) {
        viewport.style.setProperty('--split', `${splitPct.toFixed(2)}%`);
      }
      if (compareDivider) {
        compareDivider.setAttribute('aria-valuenow', String(Math.round(splitPct)));
      }
      if (tagLeft) tagLeft.classList.toggle('is-hidden', splitPct < 14);
      if (tagRight) tagRight.classList.toggle('is-hidden', splitPct > 86);

      splitPresetBtns.forEach((btn) => {
        const target = Number(btn.dataset.splitPreset);
        btn.classList.toggle('is-active', Math.abs(splitPct - target) <= 2);
      });
    }

    if (compareVideo && viewport && compareDivider) {
      setSplit(50);

      const updateSplitFromClientX = (clientX) => {
        const rect = viewport.getBoundingClientRect();
        const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
        setSplit(pct);
      };

      // Drag directly from divider handle OR horizontal drag anywhere on viewport
      viewport.addEventListener('pointerdown', (e) => {
        pointerDownX = e.clientX;
        didDragViewport = false;
        const onHandle = e.target.closest('[data-compare-divider]');
        if (onHandle) {
          isSliding = true;
          didDragViewport = true;
          viewport.classList.add('is-sliding');
          viewport.setPointerCapture(e.pointerId);
          updateSplitFromClientX(e.clientX);
        }
      });

      viewport.addEventListener('pointermove', (e) => {
        if (pointerDownX === null) return;
        if (!isSliding && Math.abs(e.clientX - pointerDownX) > 6) {
          isSliding = true;
          didDragViewport = true;
          viewport.classList.add('is-sliding');
          try {
            viewport.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        if (isSliding) {
          updateSplitFromClientX(e.clientX);
        }
      });

      const stopSlide = (e) => {
        if (isSliding) {
          isSliding = false;
          viewport.classList.remove('is-sliding');
          try {
            viewport.releasePointerCapture(e.pointerId);
          } catch (_) {}
        }
        pointerDownX = null;
      };

      viewport.addEventListener('pointerup', stopSlide);
      viewport.addEventListener('pointercancel', stopSlide);

      compareDivider.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          e.stopPropagation();
          setSplit(splitPct - 5);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          setSplit(splitPct + 5);
        }
      });

      splitPresetBtns.forEach((btn) => {
        btn.addEventListener('click', () => setSplit(Number(btn.dataset.splitPreset)));
      });
    }

    // --- Frame-Locked Dual Video Playback & Scrubbing ---
    let currentFrame = posterFrame;
    let speed = 1.0;
    let rafId = null;

    function syncCompareTime(targetTime) {
      if (!compareVideo) return;
      const cmpDur = compareVideo.duration;
      if (cmpDur && Number.isFinite(cmpDur)) {
        const clampedCmp = Math.min(Math.max(0, cmpDur - 0.01), targetTime);
        if (Math.abs(compareVideo.currentTime - clampedCmp) > 0.025) {
          compareVideo.currentTime = clampedCmp;
        }
        // If compare clip is shorter (e.g. 6s vs 11s), indicate range cleanly when past its end
        const pastRange = targetTime > cmpDur + 0.05;
        if (tagRight && tagRight.dataset.baseLabel) {
          tagRight.textContent = pastRange
            ? `${tagRight.dataset.baseLabel} (0–${Math.round(cmpDur)}S)`
            : tagRight.dataset.baseLabel;
        }
      } else {
        compareVideo.currentTime = targetTime;
      }
    }

    function updateUI(frameIdx) {
      currentFrame = Math.max(0, Math.min(totalFrames - 1, frameIdx));
      const pct = (currentFrame / (totalFrames - 1)) * 100;
      if (fill) fill.style.width = `${pct}%`;
      if (head) head.style.left = `${pct}%`;
      if (frameOut) {
        const secs = (currentFrame / fps).toFixed(2).padStart(5, '0');
        frameOut.textContent = `${secs}s · F ${pad(currentFrame + 1, 3)} / ${totalFrames}`;
      }
      if (playBtn) {
        playBtn.textContent = mainVideo.paused ? 'Play' : 'Pause';
      }
      if (hudText) {
        hudText.textContent = mainVideo.paused
          ? `F ${pad(currentFrame + 1, 3)} · STILL`
          : `${speed === 1 ? '1.0×' : '0.5×'} SYNC`;
      }
      if (hud) {
        hud.dataset.frozen = mainVideo.paused ? 'true' : 'false';
      }
      speedBtns.forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.speed) === speed);
      });
    }

    function seekToFrame(frameIdx) {
      const clamped = Math.max(0, Math.min(totalFrames - 1, frameIdx));
      const maxDur =
        mainVideo.duration && Number.isFinite(mainVideo.duration)
          ? mainVideo.duration - 0.004
          : totalFrames / fps;
      const t = Math.min(maxDur, (clamped + 0.35) / fps);
      mainVideo.currentTime = t;
      syncCompareTime(t);
      updateUI(clamped);
    }

    function tick() {
      if (mainVideo.paused) return;
      const f = Math.min(totalFrames - 1, Math.floor(mainVideo.currentTime * fps + 0.05));
      if (compareVideo) {
        const cmpDur = compareVideo.duration;
        if (!cmpDur || mainVideo.currentTime <= cmpDur - 0.02) {
          if (compareVideo.paused) {
            compareVideo.playbackRate = speed;
            compareVideo.play().catch(() => {});
          }
          if (Math.abs(compareVideo.currentTime - mainVideo.currentTime) > 0.032) {
            compareVideo.currentTime = mainVideo.currentTime;
          }
        } else if (!compareVideo.paused) {
          compareVideo.pause();
        }
      }
      updateUI(f);
      rafId = requestAnimationFrame(tick);
    }

    function pauseBoth() {
      mainVideo.pause();
      if (compareVideo) compareVideo.pause();
      if (rafId) cancelAnimationFrame(rafId);
      updateUI(currentFrame);
    }

    function playBoth() {
      if (currentFrame >= totalFrames - 1) {
        mainVideo.currentTime = 0;
        if (compareVideo) compareVideo.currentTime = 0;
        currentFrame = 0;
      } else {
        const targetTime = (currentFrame + 0.35) / fps;
        if (Math.abs(mainVideo.currentTime - targetTime) > 0.04) {
          mainVideo.currentTime = targetTime;
        }
        syncCompareTime(mainVideo.currentTime);
      }
      mainVideo.playbackRate = speed;
      if (compareVideo) {
        compareVideo.playbackRate = speed;
        if (!compareVideo.duration || mainVideo.currentTime < compareVideo.duration - 0.02) {
          compareVideo.play().catch(() => {});
        }
      }
      mainVideo.play().then(tick).catch(() => {});
    }

    function togglePlay() {
      if (!mainVideo.paused) {
        pauseBoth();
      } else {
        playBoth();
      }
    }

    function stepFrame(targetFrame) {
      pauseBoth();
      seekToFrame(targetFrame);
    }

    mainVideo.addEventListener('play', () => {
      updateUI(currentFrame);
      tick();
    });

    mainVideo.addEventListener('pause', () => {
      if (compareVideo && !compareVideo.paused) compareVideo.pause();
      if (rafId) cancelAnimationFrame(rafId);
      updateUI(currentFrame);
    });

    mainVideo.addEventListener('ended', () => {
      if (rafId) cancelAnimationFrame(rafId);
      mainVideo.currentTime = 0;
      if (compareVideo) {
        compareVideo.currentTime = 0;
        compareVideo.playbackRate = speed;
        compareVideo.play().catch(() => {});
      }
      mainVideo.play().then(tick).catch(() => {});
    });

    if (playBtn) playBtn.addEventListener('click', togglePlay);
    if (viewport) {
      viewport.addEventListener('click', (e) => {
        if (didDragViewport || e.target.closest('[data-compare-divider]')) {
          didDragViewport = false;
          return;
        }
        togglePlay();
      });
    }
    if (prevBtn) prevBtn.addEventListener('click', () => stepFrame(currentFrame - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepFrame(currentFrame + 1));

    speedBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        speed = Number(btn.dataset.speed);
        mainVideo.playbackRate = speed;
        if (compareVideo) compareVideo.playbackRate = speed;
        updateUI(currentFrame);
      });
    });

    cueBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const target = Number(btn.dataset.wipCue);
        const shouldScroll = btn.dataset.scrollToPlayer === 'true';
        if (shouldScroll) {
          root.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        stepFrame(target);
      });
    });

    if (scrubber) {
      bindScrubber(scrubber, () => totalFrames, (f) => stepFrame(f));
    }

    root.addEventListener('keydown', (e) => {
      if (e.target.closest('[data-compare-divider]')) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepFrame(currentFrame - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepFrame(currentFrame + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    });

    const onReady = () => seekToFrame(posterFrame);
    if (mainVideo.readyState >= 1) onReady();
    else mainVideo.addEventListener('loadedmetadata', onReady, { once: true });

    if ('IntersectionObserver' in window) {
      let hasAutoStarted = false;
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !hasAutoStarted) {
              hasAutoStarted = true;
              currentFrame = 0;
              mainVideo.currentTime = 0;
              if (compareVideo) compareVideo.currentTime = 0;
              playBoth();
            } else if (!entry.isIntersecting && !mainVideo.paused) {
              pauseBoth();
            }
          });
        },
        { threshold: 0.35 }
      );
      io.observe(root);
    }
  }

  /* ------------------------------------------------------------------------
     6. Optional Unlisted YouTube Embed Support (for future large reels)
     ------------------------------------------------------------------------ */
  function initYouTubeEmbeds() {
    document.querySelectorAll('[data-youtube-url]').forEach((el) => {
      const raw = (el.dataset.youtubeUrl || '').trim();
      if (!raw) return;
      const match = raw.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{11})/);
      if (!match) return;
      const id = match[1];
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1&color=white`;
      iframe.title = el.dataset.youtubeTitle || 'Project Video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';
      el.innerHTML = '';
      el.appendChild(iframe);
    });
  }

  /* ------------------------------------------------------------------------
     7. Pure-Black Darkroom Lightbox for High-Res Stills
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const lb = document.getElementById('lightbox');
    if (!lb) return;

    const lbImg = lb.querySelector('[data-lb-img]');
    const lbCaption = lb.querySelector('[data-lb-caption]');
    const lbMeta = lb.querySelector('[data-lb-meta]');
    const closeBtns = lb.querySelectorAll('[data-lb-close]');

    function openLightbox(src, caption, meta) {
      lbImg.src = src;
      lbImg.alt = caption || '';
      if (lbCaption) lbCaption.textContent = caption || '';
      if (lbMeta) lbMeta.textContent = meta || '';
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-zoom-src]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(
          trigger.dataset.zoomSrc,
          trigger.dataset.zoomCaption,
          trigger.dataset.zoomMeta
        );
      });
    });

    closeBtns.forEach((btn) => btn.addEventListener('click', closeLightbox));
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.classList.contains('lightbox__canvas')) {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lb.classList.contains('is-open')) {
        closeLightbox();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initReveals();
    initYouTubeEmbeds();
    initImpactStudyPlayer(document.getElementById('impact-player'));
    initBreakdownPlayer(document.getElementById('breakdown-player'));
    initLightbox();
  });
})();
