/* Visual Metronome — Layout v2
 *
 * Responsibilities (all isolated from script.js):
 *   1. Theme: read user preference, persist, toggle.
 *   2. DOM reorg: at startup, move the existing control-groups out of
 *      the legacy .controls container and into the new transport bar +
 *      Display / Sound / Rhythm panels. All element IDs are preserved
 *      so script.js handlers continue to work without modification.
 *   3. Icon-rail flyout panel: open/close on desktop.
 *   4. Bottom sheet: drag-to-expand on mobile.
 *   5. More menu: open/close, click-outside dismiss.
 */
(function () {
  'use strict';

  // ───── Theme ───────────────────────────────────────────────────────────
  var THEME_KEY = 'vm.theme';

  // Read the current --vm-canvas-bg from CSS and publish it for script.js to
  // pick up. script.js's draw() and notation SVG builder consult
  // window.vmCanvasBg so the p5 stage and SVG match the active theme.
  function syncCanvasBg() {
    var c = getComputedStyle(document.documentElement)
              .getPropertyValue('--vm-canvas-bg').trim();
    if (c) window.vmCanvasBg = c;

    // Re-paint existing notation SVG rects so the new color shows
    // immediately without waiting for the next render trigger.
    document.querySelectorAll('.nd-bg-rect').forEach(function (r) {
      // Preserve practice-rhythm "your turn" green; only swap the base.
      var current = r.getAttribute('fill');
      if (current !== '#3a5c2a') r.setAttribute('fill', window.vmCanvasBg);
    });
  }

  // Default circle/ball color follows the theme — black on a light stage,
  // white on a dark stage. We only retarget the color when the input is
  // still sitting on one of the two defaults, so a user-picked color is
  // left untouched across theme toggles.
  function syncBallDefault() {
    var input = document.getElementById('circle-color');
    if (!input) return;
    var cur = (input.value || '').toLowerCase();
    if (cur !== '#000000' && cur !== '#ffffff') return;
    var hasExplicit = document.documentElement.getAttribute('data-theme');
    var prefersDark = window.matchMedia &&
                      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = hasExplicit ? hasExplicit === 'dark' : prefersDark;
    var next = isDark ? '#ffffff' : '#000000';
    if (cur === next) return;
    input.value = next;
    // script.js exposes circleColor as a global `var` at module top-level,
    // so updating window.circleColor reaches the draw loop immediately.
    if (typeof window.circleColor !== 'undefined') window.circleColor = next;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function isEffectiveDark() {
    var explicit = document.documentElement.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') return explicit === 'dark';
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function syncThemeToggleButton() {
    var btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    var dark = isEffectiveDark();
    var label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-pressed', String(dark));
  }

  function applyTheme(theme) {
    if (theme === 'dark' || theme === 'light') {
      document.documentElement.setAttribute('data-theme', theme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    syncCanvasBg();
    syncBallDefault();
    syncThemeToggleButton();
  }

  function initTheme() {
    var stored;
    try { stored = localStorage.getItem(THEME_KEY); } catch (e) { stored = null; }
    applyTheme(stored);

    var sel = document.getElementById('theme-select');
    if (sel) {
      sel.value = stored || '';
      sel.addEventListener('change', function () {
        var val = sel.value; // '' | 'light' | 'dark'
        applyTheme(val);
        try {
          if (val) localStorage.setItem(THEME_KEY, val);
          else localStorage.removeItem(THEME_KEY);
        } catch (e) { /* ignore */ }
      });
    }

    var toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var next = isEffectiveDark() ? 'light' : 'dark';
        applyTheme(next);
        if (sel) sel.value = next;
        try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
      });
    }

    // If the user changes their OS preference while the app is open AND they
    // haven't picked an explicit theme, keep the canvas color and toggle icon in sync.
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var listener = function () {
        if (!document.documentElement.getAttribute('data-theme')) {
          syncCanvasBg();
          syncBallDefault();
          syncThemeToggleButton();
        }
      };
      if (mq.addEventListener) mq.addEventListener('change', listener);
      else mq.addListener(listener);
    }
  }

  // ───── DOM reorganization ─────────────────────────────────────────────
  function $(id) { return document.getElementById(id); }

  function moveControlsIntoLayout() {
    // The legacy .controls subtree currently contains:
    //   .controls-primary  ─ play buttons, tempo controls
    //   .controls-secondary ─ all secondary controls + utility buttons
    //
    // We pull specific children OUT of it and place them into the new
    // shell. The legacy wrappers stay in place (display: contents) so
    // script.js's `.controls` query for zoom still finds something.

    // ── Transport ──
    var transportPlay = $('transport-play-slot');
    var transportTempoSlot = $('transport-tempo-slot');
    var transportMetaSlot  = $('transport-meta-slot');

    var playBtnGroup = document.querySelector('.controls .play-button-group');
    if (playBtnGroup && transportPlay) {
      transportPlay.appendChild(playBtnGroup);
    }

    var tempoControls = document.querySelector('.controls .tempo-controls');
    if (tempoControls && transportTempoSlot) {
      transportTempoSlot.appendChild(tempoControls);
    }

    // Wrap the beats/measure and beat-note selects in compact meta blocks
    var beatsSelect = $('time-signature');
    var beatsGroup  = beatsSelect && beatsSelect.closest('.control-group');
    if (beatsGroup && transportMetaSlot) {
      var beatsMeta = document.createElement('div');
      beatsMeta.className = 'meta-group';
      beatsMeta.id = 'tr-beats-group';
      var beatsLabel = document.createElement('span');
      beatsLabel.className = 'meta-label';
      beatsLabel.textContent = 'Beats';
      beatsMeta.appendChild(beatsLabel);
      beatsMeta.appendChild(beatsSelect);
      transportMetaSlot.appendChild(beatsMeta);
      // The original control-group wrapper is now empty; we can leave it.
      if (beatsGroup.parentNode) beatsGroup.parentNode.removeChild(beatsGroup);
    }

    var beatNoteRow = $('beat-note-row');
    if (beatNoteRow && transportMetaSlot) {
      // Repackage with the unified meta style
      var noteSelect = $('beat-note-select');
      var beatNoteMeta = document.createElement('div');
      beatNoteMeta.className = 'meta-group';
      beatNoteMeta.id = 'tr-beat-note-group';
      // Mirror display:none/show behavior of the original wrapper:
      beatNoteMeta.style.display = beatNoteRow.style.display || 'none';
      var noteLabel = document.createElement('span');
      noteLabel.className = 'meta-label';
      noteLabel.textContent = 'Beat';
      beatNoteMeta.appendChild(noteLabel);
      if (noteSelect) beatNoteMeta.appendChild(noteSelect);
      transportMetaSlot.appendChild(beatNoteMeta);
      // Mirror visibility changes back onto the wrapper so script.js's
      // existing `beat-note-row.style.display = ...` calls continue to
      // hide/show this UI even though the markup has moved.
      try {
        Object.defineProperty(beatNoteRow.style, 'display', {
          configurable: true,
          get: function () { return beatNoteMeta.style.display; },
          set: function (val) { beatNoteMeta.style.display = val; }
        });
      } catch (e) {
        // Fallback: poll via MutationObserver on the original wrapper
        new MutationObserver(function () {
          beatNoteMeta.style.display = beatNoteRow.style.display || 'none';
        }).observe(beatNoteRow, { attributes: true, attributeFilter: ['style'] });
      }
      // Hide the original empty wrapper either way
      beatNoteRow.style.visibility = 'hidden';
      beatNoteRow.style.position = 'absolute';
      beatNoteRow.style.pointerEvents = 'none';
      beatNoteRow.style.width = '0';
      beatNoteRow.style.height = '0';
      beatNoteRow.style.overflow = 'hidden';
    }

    // ── Animation type → transport meta (always visible) ──
    var animSelect = $('animal-selector');
    if (animSelect && transportMetaSlot) {
      var origAnimGroup = animSelect.closest('.control-group');
      var animMeta = document.createElement('div');
      animMeta.className = 'meta-group meta-group--anim';
      animMeta.id = 'tr-animation-group';
      var animLabel = document.createElement('span');
      animLabel.className = 'meta-label';
      animLabel.textContent = 'Animation';
      animMeta.appendChild(animLabel);
      var animRow = document.createElement('div');
      animRow.className = 'meta-anim-row';
      animRow.appendChild(animSelect);
      var selfieBtn = $('conductor-selfie-btn');
      if (selfieBtn) animRow.appendChild(selfieBtn);
      var circleSelfieBtn = $('circle-selfie-btn');
      if (circleSelfieBtn) animRow.appendChild(circleSelfieBtn);
      animMeta.appendChild(animRow);
      // Place animation at the start of the meta slot so it reads as
      // the "mode" before beats / beat note.
      transportMetaSlot.insertBefore(animMeta, transportMetaSlot.firstChild);
      if (origAnimGroup && origAnimGroup.parentNode) {
        origAnimGroup.parentNode.removeChild(origAnimGroup);
      }
    }

    // ── Display panel ──
    var displayBody = $('panel-display-body');
    if (displayBody) {
      // Direction
      var dirGroup = $('direction-group');
      if (dirGroup) displayBody.appendChild(dirGroup);

      // Color (circle/animation)
      var colorGroup = $('color-picker-group');
      if (colorGroup) displayBody.appendChild(colorGroup);

      // Notation ball shape + color (score mode only — wrappers carry display:none)
      var ballGroup = $('notation-ball-group');
      if (ballGroup) displayBody.appendChild(ballGroup);
      var ballColorGroup = $('notation-ball-color-group');
      if (ballColorGroup) displayBody.appendChild(ballColorGroup);

      // Animation size — pull the floating right-rail slider into the panel
      var sizeRail = $('anim-size-rail');
      if (sizeRail) {
        var wrap = document.createElement('div');
        wrap.className = 'anim-size-rail-inline';
        var headerRow = document.createElement('div');
        headerRow.className = 'anim-size-header';
        var lbl = document.createElement('label');
        lbl.setAttribute('for', 'anim-size-slider');
        lbl.textContent = 'Animation size';
        var valEl = document.createElement('span');
        valEl.id = 'anim-size-value';
        valEl.className = 'anim-size-value';
        headerRow.appendChild(lbl);
        headerRow.appendChild(valEl);
        wrap.appendChild(headerRow);
        // Move just the slider, drop the +/- labels (the slider is self-explanatory in horizontal)
        var slider = $('anim-size-slider');
        if (slider) {
          // Reset writing-mode/dir that were set in the legacy CSS
          slider.style.writingMode = 'horizontal-tb';
          slider.style.direction = 'ltr';
          var syncSizeLabel = function () {
            var v = parseInt(slider.value, 10) || 5;
            var factor = v <= 5 ? (0.75 + (v - 1) * 0.0625) : (1.0 + (v - 5) * 0.1875);
            valEl.textContent = Math.round(factor * 100) + '%';
          };
          slider.addEventListener('input', syncSizeLabel);
          slider.addEventListener('change', syncSizeLabel);
          syncSizeLabel();
          wrap.appendChild(slider);
        }
        displayBody.appendChild(wrap);
        // Remove the now-empty rail wrapper
        if (sizeRail.parentNode) sizeRail.parentNode.removeChild(sizeRail);
      }

      // Flash on beat is a visual effect, so it belongs with Display
      var flashCb = $('flash-enabled');
      var flashGroup = flashCb && flashCb.closest('.setting-group');
      if (flashGroup) displayBody.appendChild(flashGroup);
    }

    // ── Sound panel ──
    var soundBody = $('panel-sound-body');
    if (soundBody) {
      var subdivGroup = $('subdivision-group');
      if (subdivGroup) soundBody.appendChild(subdivGroup);

      // Pull a subset of advanced settings out of the settings modal into Sound
      var metronomeSoundGroup = $('metronome-sound-group');
      if (metronomeSoundGroup) soundBody.appendChild(metronomeSoundGroup);

      var rockGroup  = $('rock-beat-setting-group');
      if (rockGroup) soundBody.appendChild(rockGroup);
      var waltzGroup = $('waltz-beat-setting-group');
      if (waltzGroup) soundBody.appendChild(waltzGroup);

      // Move some checkbox toggles too (accent, voice count, sound on) — we
      // identify them by their checkbox ID and lift the parent .setting-group.
      ['accent-enabled', 'voice-count-enabled', 'animal-sound-enabled'].forEach(function (id) {
        var cb = document.getElementById(id);
        if (!cb) return;
        var group = cb.closest('.setting-group');
        if (group) soundBody.appendChild(group);
      });
    }

    // ── Practice panel (data-panel="rhythm") ──
    var rhythmBody = $('panel-rhythm-body');
    if (rhythmBody) {
      var intro = document.createElement('p');
      intro.className = 'setting-hint practice-intro';
      intro.textContent = 'Choose how the metronome plays. One mode at a time — ' +
        'it stays on until you switch back to Steady beat.';
      rhythmBody.appendChild(intro);

      // Build mode choices. We *reuse* the existing util-button IDs by
      // moving them into the panel and wrapping with rich content.
      // modes.js turns a mode on when its button is clicked.
      var defs = [
        { id: 'steady-beat-btn',     emoji: '⏱️', title: 'Steady beat',
          sub: 'Plain metronome, no practice mode', noEditor: true },
        { id: 'two-measure-btn',     emoji: '⚡', title: 'Two-Measure Pattern',
          sub: 'Define two alternating measures', editor: 'two-measure-modal' },
        { id: 'custom-rhythm-btn',   emoji: '🥁', title: 'Custom Rhythm',
          sub: 'Write a one-measure rhythm on the score', editor: 'custom-rhythm-modal' },
        { id: 'song-sections-btn',   emoji: '🎶', title: 'Song Sections',
          sub: 'Tempo + meter changes through a song', editor: 'song-sections-modal' },
        { id: 'counting-trainer-btn', emoji: '🎯', title: 'Counting Trainer',
          sub: 'Keep count in your head through silent bars', editor: 'counting-trainer-modal' }
      ];
      defs.forEach(function (def) {
        var btn = $(def.id);
        if (!btn) return;
        // Strip legacy classes that styled the button as a small icon-only
        btn.classList.remove('utility-btn');
        btn.classList.add('pattern-btn');
        // Wipe any title-only short text and rebuild the inner markup
        btn.removeAttribute('title');
        btn.innerHTML =
          '<span class="pattern-emoji" aria-hidden="true">' + def.emoji + '</span>' +
          '<span class="pattern-text">' + def.title +
            '<span class="pattern-sub">' + def.sub + '</span>' +
          '</span>' +
          '<span class="pattern-dot" aria-hidden="true"></span>' +
          (def.noEditor ? '' : '<span class="pattern-chev" aria-hidden="true">▸</span>');
        rhythmBody.appendChild(btn);

        // The mode's settings (once a popup) open inline right under its
        // card. Its module still shows/hides it with the 'hidden' class.
        var editor = def.editor && $(def.editor);
        if (editor) {
          editor.classList.remove('settings-modal');
          editor.classList.add('mode-editor');
          rhythmBody.appendChild(editor);
        }
      });
    }

    // ── Notation display + practice rhythm row → stage (below canvas) ──
    var stage = document.querySelector('.app-shell .stage');
    var notation = $('notation-display-wrapper');
    var practice = $('practice-rhythm-row');
    var crmToggle = $('crm-toggle-row');
    if (stage) {
      if (notation) stage.appendChild(notation);
      if (practice) stage.appendChild(practice);
      if (crmToggle) stage.appendChild(crmToggle);
    }

    // ── Hide the legacy container completely ──
    var legacy = document.querySelector('body > .container');
    if (legacy) {
      legacy.style.display = 'none';
    }

    // ── Remote button → header bar ──
    var remoteBtn = $('remote-btn');
    var remoteSlot = $('header-remote-slot');
    if (remoteBtn && remoteSlot) {
      remoteBtn.classList.remove('utility-btn', 'hidden');
      remoteBtn.classList.add('header-btn', 'header-btn--labeled');
      remoteBtn.innerHTML =
        '<span class="header-btn-icon" aria-hidden="true">' +
          '<svg class="vm-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>' +
          '</svg>' +
        '</span>' +
        '<span class="header-btn-label">Remote</span>';
      remoteBtn.title = 'Phone Remote Control';
      remoteBtn.setAttribute('aria-label', 'Phone Remote Control');
      remoteSlot.appendChild(remoteBtn);
    }
  }

  // ───── Icon rail / panel ───────────────────────────────────────────────
  var openDesktopPanel = null;   // set by initRailPanels; used by window.vmShowPanel

  function initRailPanels() {
    var rail = document.getElementById('icon-rail');
    var host = document.getElementById('panel-host');
    var scrim = document.getElementById('panel-scrim');
    if (!rail || !host) return;

    function closePanel() {
      host.classList.remove('open');
      host.setAttribute('aria-hidden', 'true');
      host.inert = true;
      if (scrim) scrim.classList.remove('open');
      var pressed = rail.querySelector('[aria-pressed="true"]');
      if (pressed) pressed.setAttribute('aria-pressed', 'false');
    }

    function openPanel(name) {
      var panels = host.querySelectorAll('.panel');
      var match = host.querySelector('.panel[data-panel="' + name + '"]');
      if (!match) return;
      panels.forEach(function (p) { p.classList.toggle('is-open', p === match); });
      host.classList.add('open');
      host.setAttribute('aria-hidden', 'false');
      host.inert = false;
      if (scrim) scrim.classList.add('open');
      rail.querySelectorAll('.rail-btn').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.panel === name));
      });
      // Sync panel header icon & label from the matching rail button
      var meta = {
        display: { label: 'Display' },
        sound:   { label: 'Sound' },
        rhythm:  { label: 'Practice' }
      }[name] || { label: '' };
      var emEl = document.getElementById('panel-host-emoji');
      var nmEl = document.getElementById('panel-host-name');
      var railBtn = rail.querySelector('.rail-btn[data-panel="' + name + '"] .rail-icon');
      if (emEl && railBtn) emEl.innerHTML = railBtn.innerHTML;
      if (nmEl) nmEl.textContent = meta.label;
    }

    rail.querySelectorAll('.rail-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.dataset.panel;
        if (btn.getAttribute('aria-pressed') === 'true') {
          closePanel();
        } else {
          openPanel(name);
        }
      });
    });

    openDesktopPanel = openPanel;

    var closeBtn = host.querySelector('.panel-close');
    if (closeBtn) closeBtn.addEventListener('click', closePanel);

    if (scrim) scrim.addEventListener('click', closePanel);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && host.classList.contains('open')) {
        if (document.querySelector('.settings-modal:not(.hidden), .camera-modal:not(.hidden)')) return;
        closePanel();
      }
    });
  }

  // ───── Bottom sheet & compact transport ────────────────────────────────
  function initSheet() {
    var sheet = document.getElementById('mobile-sheet');
    var transportBar = document.getElementById('transport-bar');
    var desktopCompactBtn = document.getElementById('transport-compact-btn');
    if (!sheet) return;

    var tabs = sheet.querySelectorAll('.sheet-tab');
    var grip = sheet.querySelector('.sheet-grip');
    var expandBtn = document.getElementById('sheet-expand-btn');
    var collapseBtn = document.getElementById('sheet-collapse-btn');
    var activeTab = tabs.length ? tabs[0].dataset.panel : null;

    function syncSheetChrome() {
      var isCollapsed = sheet.classList.contains('collapsed');
      var isCompact = sheet.classList.contains('compact');
      var isExpanded = !isCollapsed && !isCompact;
      tabs.forEach(function (t) {
        t.setAttribute('aria-pressed', String(isExpanded && t.dataset.panel === activeTab));
      });
      if (expandBtn) {
        expandBtn.hidden = isExpanded;
        var upLabel = isCompact ? 'Show all controls' : 'Expand panels';
        expandBtn.setAttribute('aria-label', upLabel);
        expandBtn.setAttribute('title', upLabel);
      }
      if (collapseBtn) {
        collapseBtn.hidden = isCompact;
        var downLabel = isExpanded ? 'Hide panel' : 'Minimize controls';
        collapseBtn.setAttribute('aria-label', downLabel);
        collapseBtn.setAttribute('title', downLabel);
      }
    }

    function expand() {
      sheet.classList.remove('collapsed', 'compact');
      syncSheetChrome();
    }
    function collapse() {
      sheet.classList.add('collapsed');
      sheet.classList.remove('compact');
      syncSheetChrome();
    }
    function minimize() {
      sheet.classList.add('collapsed', 'compact');
      syncSheetChrome();
    }
    function stepUp() {
      if (sheet.classList.contains('compact')) {
        collapse();
        return true;
      }
      if (sheet.classList.contains('collapsed')) {
        expand();
        return true;
      }
      return false;
    }
    function stepDown() {
      if (!sheet.classList.contains('collapsed')) {
        collapse();
        return true;
      }
      if (!sheet.classList.contains('compact')) {
        minimize();
        return true;
      }
      return false;
    }

    if (desktopCompactBtn && transportBar) {
      desktopCompactBtn.addEventListener('click', function () {
        var isCompact = transportBar.classList.toggle('compact');
        var label = isCompact ? 'Show all controls' : 'Minimize controls';
        desktopCompactBtn.setAttribute('aria-pressed', String(isCompact));
        desktopCompactBtn.setAttribute('aria-label', label);
        desktopCompactBtn.setAttribute('title', label);
      });
    }

    if (grip) {
      var startY = null;
      var swiped = false;
      var swipeResetTimer = 0;

      if (expandBtn) {
        expandBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (swiped) { swiped = false; return; }
          stepUp();
        });
      }
      if (collapseBtn) {
        collapseBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (swiped) { swiped = false; return; }
          stepDown();
        });
      }

      // When only one direction is available (compact or expanded), tapping
      // anywhere on the grip bar steps back toward the middle position.
      grip.addEventListener('click', function () {
        if (swiped) { swiped = false; return; }
        if (sheet.classList.contains('compact')) {
          stepUp();
        } else if (!sheet.classList.contains('collapsed')) {
          stepDown();
        }
      });

      // Swipe down on the grip to step down (expanded -> collapsed -> compact);
      // swipe up to step back up (compact -> collapsed -> expanded).
      grip.addEventListener('touchstart', function (e) {
        startY = e.touches[0].clientY;
        swiped = false;
      }, { passive: true });
      grip.addEventListener('touchmove', function (e) {
        if (startY == null) return;
        var dy = e.touches[0].clientY - startY;
        if (dy > 24) {
          if (stepDown()) swiped = true;
          startY = null;
        } else if (dy < -24) {
          if (stepUp()) swiped = true;
          startY = null;
        }
      }, { passive: true });
      var endTouch = function () {
        startY = null;
        if (swiped) {
          clearTimeout(swipeResetTimer);
          swipeResetTimer = setTimeout(function () { swiped = false; }, 350);
        }
      };
      grip.addEventListener('touchend', endTouch, { passive: true });
      grip.addEventListener('touchcancel', endTouch, { passive: true });
    }

    // Tabs
    function showTab(name) {
      activeTab = name;
      syncSheetChrome();
      var mobileHost = document.getElementById('panel-host-mobile');
      var panels = mobileHost ? mobileHost.querySelectorAll('.panel') : [];
      panels.forEach(function (p) { p.classList.toggle('is-open', p.dataset.panel === name); });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        if (sheet.classList.contains('collapsed')) expand();
        showTab(t.dataset.panel);
      });
    });

    // Auto-collapse the expanded mobile sheet when playback starts so the
    // visual metronome stage expands back to full size.
    ['play-btn', 'count-in-1-play-btn', 'count-in-play-btn'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', function () {
        if (!sheet.classList.contains('collapsed')) collapse();
      });
    });

    syncSheetChrome();

    // Sync DOM: on small screens, move the panel content into the
    // mobile host; on larger screens, into the desktop host. We do this
    // once on init based on the viewport and again on breakpoint change.
    var mq = window.matchMedia('(max-width: 900px)');
    function syncHosts(matches) {
      var desktopHost = document.getElementById('panel-host');
      var mobileHost  = document.getElementById('panel-host-mobile');
      var transportDesktop = document.getElementById('transport-bar');
      var transportMobile  = document.getElementById('sheet-transport');
      if (!desktopHost || !mobileHost) return;

      ['display', 'sound', 'rhythm'].forEach(function (name) {
        var current = document.querySelector('.panel[data-panel="' + name + '"]');
        if (!current) return;
        var target = matches ? mobileHost : desktopHost;
        if (current.parentElement !== target) target.appendChild(current);
      });

      // Move transport contents
      if (transportDesktop && transportMobile) {
        var playSlot   = document.getElementById('transport-play-slot');
        var tempoSlot  = document.getElementById('transport-tempo-slot');
        var metaSlot   = document.getElementById('transport-meta-slot');
        var mPlaySlot  = document.getElementById('sheet-play-slot');
        var mTempoSlot = document.getElementById('sheet-tempo-slot');
        var mMetaSlot  = document.getElementById('sheet-meta-slot');

        if (matches) {
          if (mPlaySlot && playSlot && playSlot.firstChild)   mPlaySlot.appendChild(playSlot.firstChild);
          if (mTempoSlot && tempoSlot && tempoSlot.firstChild) mTempoSlot.appendChild(tempoSlot.firstChild);
          if (mMetaSlot && metaSlot) {
            while (metaSlot.firstChild) mMetaSlot.appendChild(metaSlot.firstChild);
          }
        } else {
          if (playSlot && mPlaySlot && mPlaySlot.firstChild)  playSlot.appendChild(mPlaySlot.firstChild);
          if (tempoSlot && mTempoSlot && mTempoSlot.firstChild) tempoSlot.appendChild(mTempoSlot.firstChild);
          if (metaSlot && mMetaSlot) {
            while (mMetaSlot.firstChild) metaSlot.appendChild(mMetaSlot.firstChild);
          }
        }
      }
    }
    syncHosts(mq.matches);
    // Now that the panels live in the correct host for this viewport,
    // pick the default tab so the sheet has content the first time the
    // user opens it (instead of expanding to an empty panel area).
    if (activeTab) showTab(activeTab);

    var listener = function (e) {
      syncHosts(e.matches);
      // After the panels move between hosts, re-apply the active tab.
      if (activeTab) showTab(activeTab);
    };
    if (mq.addEventListener) mq.addEventListener('change', listener);
    else mq.addListener(listener);

    // Lets modules open a panel (e.g. the mode badge opening Practice):
    // the bottom sheet's tab on phones, the side flyout on desktop.
    window.vmShowPanel = function (name) {
      if (mq.matches) {
        expand();
        showTab(name);
      } else if (openDesktopPanel) {
        openDesktopPanel(name);
      }
    };
  }

// ───── Init ────────────────────────────────────────────────────────────
  function init() {
    initTheme();
    moveControlsIntoLayout();
    initRailPanels();
    initSheet();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
