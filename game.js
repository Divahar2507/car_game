/* ==========================================================================
   TurboLane — Code & Math Highway Racer Engine
   Learn Game Dev by reading these 5 sections in order:
     1. Configuration & State
     2. Spawners (Fair Traffic, Coins, Quiz Answer Gates)
     3. Update Loop (dt physics, collisions, scoring)
     4. Canvas Renderer (road, cars, gates, particles)
     5. Controls & Main requestAnimationFrame Loop
   ========================================================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;   // logical width: 480
  const H = canvas.height;  // logical height: 720

  // Road geometry (3 clean lanes)
  const ROAD_LEFT = 54;
  const ROAD_RIGHT = W - 54;
  const ROAD_WIDTH = ROAD_RIGHT - ROAD_LEFT;
  const LANE_COUNT = 3;
  const LANE_WIDTH = ROAD_WIDTH / LANE_COUNT;
  const laneCenter = (lane) => ROAD_LEFT + LANE_WIDTH * (lane + 0.5);

  const SPEED_PRESETS = {
    chill: { base: 245, max: 470, accel: 9 },
    normal: { base: 310, max: 620, accel: 13 },
    turbo: { base: 390, max: 760, accel: 18 }
  };

  const STORAGE_BEST = 'turbolane_best_v1';
  const STORAGE_COINS = 'turbolane_total_coins_v1';

  // DOM helpers
  const $ = (id) => document.getElementById(id);
  const hudScore = $('hudScore');
  const hudBest = $('hudBest');
  const hudLevel = $('hudLevel');
  const hudLives = $('hudLives');
  const hudNitro = $('hudNitro');
  const hudStreak = $('hudStreak');
  const quizBanner = $('quizBanner');
  const quizTag = $('quizTag');
  const quizPrompt = $('quizPrompt');
  const feedbackBanner = $('feedbackBanner');
  const startOverlay = $('startOverlay');
  const pauseOverlay = $('pauseOverlay');
  const gameOverOverlay = $('gameOverOverlay');
  const soundBtn = $('soundBtn');

  function loadNum(key) {
    try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
  }
  function saveNum(key, val) {
    try { localStorage.setItem(key, String(val)); } catch {}
  }

  // ---------- 1. State ----------
  const game = {
    phase: 'menu', // 'menu' | 'playing' | 'paused' | 'gameover'
    mode: 'mixed', // 'mixed' | 'math' | 'code' | 'arcade'
    speedPreset: 'normal',
    score: 0,
    best: loadNum(STORAGE_BEST),
    totalCoins: loadNum(STORAGE_COINS),
    runCoins: 0,
    distance: 0,
    level: 1,
    lives: 3,
    speed: 260,
    roadScroll: 0,
    shake: 0,
    nitro: 50,      // 0..100
    nitroTimer: 0,  // seconds left
    invulnTimer: 0,
    streak: 0,
    askedCount: 0,
    correctCount: 0,
    missedQuestions: [],
    player: {
      lane: 1,
      x: laneCenter(1),
      y: H - 122,
      w: 50,
      h: 88,
      tilt: 0
    },
    traffic: [],
    coins: [],
    gates: [],
    particles: [],
    popups: [],
    trafficTimer: 0.9,
    coinTimer: 1.4,
    gateTimer: 3.4,
    sceneryOffset: 0
  };

  let feedbackTimeout = null;
  function showFeedback(text, good) {
    feedbackBanner.textContent = text;
    feedbackBanner.className = 'feedback-banner ' + (good ? 'good' : 'bad');
    clearTimeout(feedbackTimeout);
    feedbackTimeout = setTimeout(() => {
      feedbackBanner.classList.add('hidden');
    }, 1500);
  }

  function updateHUD() {
    hudScore.textContent = Math.floor(game.score).toLocaleString('en-US');
    hudBest.textContent = Math.floor(game.best).toLocaleString('en-US');
    hudLevel.textContent = String(game.level);
    hudLives.textContent = '❤️'.repeat(Math.max(0, game.lives)) + '🖤'.repeat(Math.max(0, 3 - game.lives));
    hudNitro.style.width = `${Math.max(0, Math.min(100, game.nitro))}%`;
    if (game.streak >= 2) {
      hudStreak.textContent = `🔥 x${game.streak}`;
      hudStreak.classList.remove('hidden');
    } else {
      hudStreak.classList.add('hidden');
    }
  }

  function updateStartBestStrip() {
    const strip = $('startBestStrip');
    if (game.best > 0) {
      strip.textContent = `🏆 Best Score: ${Math.floor(game.best).toLocaleString('en-US')}  •  🪙 Bank: ${game.totalCoins}`;
    } else {
      strip.textContent = 'Tip: On mobile you can tap buttons OR swipe left/right!';
    }
  }

  function resetRun() {
    const preset = SPEED_PRESETS[game.speedPreset];
    game.phase = 'playing';
    game.score = 0;
    game.runCoins = 0;
    game.distance = 0;
    game.level = 1;
    game.lives = 3;
    game.speed = preset.base;
    game.shake = 0;
    game.nitro = 55;
    game.nitroTimer = 0;
    game.invulnTimer = 0;
    game.streak = 0;
    game.askedCount = 0;
    game.correctCount = 0;
    game.missedQuestions = [];
    game.player.lane = 1;
    game.player.x = laneCenter(1);
    game.player.tilt = 0;
    game.traffic = [];
    game.coins = [];
    game.gates = [];
    game.particles = [];
    game.popups = [];
    game.trafficTimer = 1.0;
    game.coinTimer = 1.3;
    game.gateTimer = 2.6;
    quizBanner.classList.add('hidden');
    feedbackBanner.classList.add('hidden');
    startOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    updateHUD();
  }

  // ---------- 2. Spawners (Guaranteed Fair!) ----------
  const CAR_PALETTES = [
    { body: '#ef4444', roof: '#991b1b', stripe: '#fca5a5' },
    { body: '#3b82f6', roof: '#1e3a8a', stripe: '#93c5fd' },
    { body: '#a855f7', roof: '#581c87', stripe: '#e9d5ff' },
    { body: '#10b981', roof: '#065f46', stripe: '#a7f3d0' },
    { body: '#eab308', roof: '#854d0e', stripe: '#fef08a' },
    { body: '#ec4899', roof: '#831843', stripe: '#fbcfe8' }
  ];

  function isGateNearY(y, pad) {
    return game.gates.some((g) => Math.abs(g.y - y) < pad);
  }

  function spawnTraffic() {
    // Keep clear runway around quiz gates so player can read & steer safely
    if (isGateNearY(-60, 260)) return;

    const lanes = [0, 1, 2];
    const blockedCount = game.level >= 3 && Math.random() < 0.35 ? 2 : 1;
    const chosen = [];
    for (let i = 0; i < blockedCount; i++) {
      const idx = Math.floor(Math.random() * lanes.length);
      chosen.push(lanes.splice(idx, 1)[0]);
    }
    const baseCarSpeed = game.speed * (0.28 + Math.random() * 0.22);
    chosen.forEach((lane) => {
      const pal = CAR_PALETTES[Math.floor(Math.random() * CAR_PALETTES.length)];
      game.traffic.push({
        lane,
        x: laneCenter(lane),
        y: -110 - Math.random() * 35,
        w: 48,
        h: 82,
        relSpeed: baseCarSpeed,
        palette: pal
      });
    });
  }

  function spawnCoinLine() {
    if (isGateNearY(-40, 180)) return;
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      game.coins.push({
        lane,
        x: laneCenter(lane),
        y: -40 - i * 52,
        r: 12,
        spin: i * 0.6,
        kind: i === count - 1 && Math.random() < 0.28 ? 'nitro' : 'coin'
      });
    }
  }

  function spawnGate() {
    if (game.mode === 'arcade') return;
    const q = window.TurboQuestions.getQuestion(game.mode, game.level);
    if (!q) return;

    game.gates.push({
      y: -90,
      h: 64,
      question: q,
      resolved: false,
      flashLane: -1,
      flashGood: false
    });

    quizTag.textContent = q.category;
    quizTag.style.background = q.category === 'MATH' ? '#fbbf24' : '#22d3ee';
    quizPrompt.textContent = q.prompt;
    quizBanner.classList.remove('hidden');
  }

  // ---------- Particle / Popup FX ----------
  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      game.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        size: 3 + Math.random() * 4,
        color
      });
    }
  }

  function addPopup(x, y, text, color) {
    game.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  // ---------- Controls ----------
  function steer(dir) {
    if (game.phase !== 'playing') return;
    const next = Math.max(0, Math.min(LANE_COUNT - 1, game.player.lane + dir));
    if (next !== game.player.lane) {
      game.player.lane = next;
      window.TurboAudio.lane();
    }
  }

  function activateNitro() {
    if (game.phase !== 'playing') return;
    if (game.nitro < 30 || game.nitroTimer > 0) return;
    game.nitroTimer = 2.6;
    game.nitro = Math.max(0, game.nitro - 40);
    window.TurboAudio.nitro();
    addPopup(game.player.x, game.player.y - 54, 'NITRO BOOST!', '#22d3ee');
    spawnParticles(game.player.x, game.player.y + 42, '#22d3ee', 14);
  }

  function togglePause() {
    if (game.phase === 'playing') {
      game.phase = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (game.phase === 'paused') {
      game.phase = 'playing';
      pauseOverlay.classList.add('hidden');
    }
  }

  // ---------- 3. Update Loop ----------
  function update(dt) {
    // Always scroll road gently on menu screen for living arcade vibe
    if (game.phase === 'menu') {
      game.roadScroll = (game.roadScroll + 170 * dt) % 80;
      game.sceneryOffset = (game.sceneryOffset + 170 * dt) % 140;
      return;
    }
    if (game.phase !== 'playing') return;

    const preset = SPEED_PRESETS[game.speedPreset];
    const targetSpeed = Math.min(preset.max, preset.base + (game.level - 1) * preset.accel * 2.2);
    const activeNitro = game.nitroTimer > 0;
    if (activeNitro) {
      game.nitroTimer = Math.max(0, game.nitroTimer - dt);
      game.speed = targetSpeed * 1.48;
      if (Math.random() < 0.7) {
        spawnParticles(game.player.x + (Math.random() - 0.5) * 14, game.player.y + 44, '#38bdf8', 1);
      }
    } else {
      game.speed += (targetSpeed - game.speed) * Math.min(1, dt * 4);
      game.nitro = Math.min(100, game.nitro + dt * 2.4);
    }

    if (game.invulnTimer > 0) game.invulnTimer = Math.max(0, game.invulnTimer - dt);
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 28);

    // Road scroll, distance, score & level
    game.roadScroll = (game.roadScroll + game.speed * dt) % 80;
    game.sceneryOffset = (game.sceneryOffset + game.speed * dt) % 140;
    game.distance += game.speed * dt * 0.08;
    game.score += (game.speed * dt * 0.05) * (activeNitro ? 1.8 : 1);
    game.level = 1 + Math.floor(game.distance / 180);

    // Smooth steering interpolation + slight body tilt
    const targetX = laneCenter(game.player.lane);
    const dx = targetX - game.player.x;
    game.player.x += dx * Math.min(1, dt * 15);
    game.player.tilt = Math.max(-0.22, Math.min(0.22, dx * 0.004));

    // Spawners
    game.trafficTimer -= dt;
    if (game.trafficTimer <= 0) {
      spawnTraffic();
      game.trafficTimer = Math.max(0.75, 1.55 - game.level * 0.07) * (activeNitro ? 0.75 : 1);
    }

    game.coinTimer -= dt;
    if (game.coinTimer <= 0) {
      spawnCoinLine();
      game.coinTimer = 2.1 + Math.random() * 1.4;
    }

    if (game.mode !== 'arcade') {
      const anyUnresolved = game.gates.some((g) => !g.resolved);
      if (!anyUnresolved) {
        game.gateTimer -= dt;
        if (game.gateTimer <= 0) {
          spawnGate();
          game.gateTimer = 3.8 + Math.random() * 1.0;
        }
      }
    }

    // Update traffic cars & collisions
    for (let i = game.traffic.length - 1; i >= 0; i--) {
      const c = game.traffic[i];
      c.y += (game.speed - c.relSpeed * 0.35) * dt;
      if (c.y > H + 120) {
        game.traffic.splice(i, 1);
        continue;
      }

      // Collision check (generous hitbox so dodging feels crisp)
      const hitX = Math.abs(c.x - game.player.x) < (c.w + game.player.w) * 0.41;
      const hitY = Math.abs(c.y - game.player.y) < (c.h + game.player.h) * 0.41;
      if (hitX && hitY) {
        if (activeNitro) {
          // Smash through traffic during nitro for extra fun!
          spawnParticles(c.x, c.y, c.palette.body, 18);
          addPopup(c.x, c.y - 20, '+50 SMASH!', '#fbbf24');
          game.score += 50;
          game.shake = 5;
          window.TurboAudio.coin();
          game.traffic.splice(i, 1);
        } else if (game.invulnTimer <= 0) {
          game.traffic.splice(i, 1);
          damagePlayer('CRASH!', c.x, c.y);
        }
      }
    }

    // Update coins & nitro pickups
    for (let i = game.coins.length - 1; i >= 0; i--) {
      const coin = game.coins[i];
      coin.y += game.speed * dt;
      coin.spin += dt * 5;
      if (coin.y > H + 40) {
        game.coins.splice(i, 1);
        continue;
      }
      const dist = Math.hypot(coin.x - game.player.x, coin.y - game.player.y);
      if (dist < 42) {
        if (coin.kind === 'nitro') {
          game.nitro = Math.min(100, game.nitro + 35);
          addPopup(coin.x, coin.y - 12, '+NITRO ⚡', '#22d3ee');
          spawnParticles(coin.x, coin.y, '#22d3ee', 10);
        } else {
          game.runCoins += 1;
          game.score += 25;
          addPopup(coin.x, coin.y - 12, '+25', '#fbbf24');
          spawnParticles(coin.x, coin.y, '#fbbf24', 7);
        }
        window.TurboAudio.coin();
        game.coins.splice(i, 1);
      }
    }

    // Update quiz answer gates
    for (let i = game.gates.length - 1; i >= 0; i--) {
      const g = game.gates[i];
      // Slightly slower than traffic so you have comfortable reading time
      g.y += game.speed * 0.52 * dt;

      if (!g.resolved && g.y + g.h * 0.5 >= game.player.y - 26) {
        g.resolved = true;
        game.askedCount += 1;
        const chosenLane = game.player.lane;
        const correctLane = g.question.answerIndex;
        g.flashLane = chosenLane;

        if (chosenLane === correctLane) {
          g.flashGood = true;
          game.correctCount += 1;
          game.streak += 1;
          const bonus = 150 + Math.min(game.streak, 5) * 30;
          game.score += bonus;
          game.nitro = Math.min(100, game.nitro + 28);
          window.TurboAudio.correct();
          spawnParticles(game.player.x, g.y, '#34d399', 22);
          addPopup(game.player.x, g.y - 20, `+${bonus} RIGHT!`, '#34d399');
          showFeedback(`✅ ${g.question.explain}`, true);
        } else {
          g.flashGood = false;
          game.streak = 0;
          game.missedQuestions.push({
            prompt: g.question.prompt,
            answer: g.question.options[correctLane],
            explain: g.question.explain
          });
          window.TurboAudio.wrong();
          spawnParticles(game.player.x, g.y, '#fb7185', 16);
          showFeedback(`❌ Ans: ${g.question.options[correctLane]} — ${g.question.explain}`, false);
          damagePlayer('WRONG LANE', game.player.x, g.y, true);
        }
        quizBanner.classList.add('hidden');
      }

      if (g.y > H + 120) {
        game.gates.splice(i, 1);
      }
    }

    // Update particles & floating popups
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.popups.length - 1; i >= 0; i--) {
      const pop = game.popups[i];
      pop.y -= 52 * dt;
      pop.life -= dt;
      if (pop.life <= 0) game.popups.splice(i, 1);
    }

    if (game.score > game.best) {
      game.best = Math.floor(game.score);
    }
    updateHUD();
  }

  function damagePlayer(label, x, y, soft) {
    game.lives -= 1;
    game.invulnTimer = soft ? 1.1 : 1.5;
    game.shake = soft ? 7 : 12;
    game.streak = 0;
    if (!soft) {
      window.TurboAudio.crash();
      spawnParticles(x, y, '#fb7185', 22);
      addPopup(x, y - 24, label, '#fb7185');
    }
    if (game.lives <= 0) {
      endGame();
    }
  }

  function endGame() {
    game.phase = 'gameover';
    quizBanner.classList.add('hidden');
    const finalScore = Math.floor(game.score);
    const prevBest = loadNum(STORAGE_BEST);
    const isRecord = finalScore > prevBest;
    if (isRecord) {
      saveNum(STORAGE_BEST, finalScore);
      game.best = finalScore;
    }
    game.totalCoins += game.runCoins;
    saveNum(STORAGE_COINS, game.totalCoins);
    window.TurboAudio.gameOver();

    const goBadge = $('goBadge');
    goBadge.textContent = isRecord ? '🏆 NEW RECORD!' : 'RACE OVER';
    goBadge.className = 'go-badge' + (isRecord ? ' record' : '');
    $('goScoreTitle').textContent = `Score: ${finalScore.toLocaleString('en-US')}`;
    $('goBest').textContent = Math.floor(game.best).toLocaleString('en-US');
    $('goDist').textContent = `${Math.floor(game.distance)}m`;
    $('goCoins').textContent = `+${game.runCoins}`;

    const accEl = $('goAccuracy');
    if (game.askedCount > 0) {
      const pct = Math.round((game.correctCount / game.askedCount) * 100);
      accEl.textContent = `${game.correctCount}/${game.askedCount} (${pct}%)`;
    } else {
      accEl.textContent = '—';
    }

    const reviewBox = $('reviewBox');
    const reviewList = $('reviewList');
    if (game.missedQuestions.length > 0) {
      reviewBox.classList.remove('hidden');
      reviewList.innerHTML = '';
      game.missedQuestions.slice(0, 4).forEach((m) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${escapeHtml(m.prompt)}</strong> → ${escapeHtml(m.answer)} (${escapeHtml(m.explain)})`;
        reviewList.appendChild(li);
      });
    } else {
      reviewBox.classList.add('hidden');
    }

    updateHUD();
    gameOverOverlay.classList.remove('hidden');
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ---------- 4. Canvas Renderer ----------
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawRoad() {
    // Grass/shoulder night gradient
    ctx.fillStyle = '#0c1522';
    ctx.fillRect(0, 0, W, H);

    // Subtle roadside lamps & blocks
    for (let y = -140 + game.sceneryOffset; y < H + 140; y += 140) {
      // Left & right city-park blocks
      ctx.fillStyle = '#132135';
      ctx.fillRect(10, y, 28, 56);
      ctx.fillRect(W - 38, y + 40, 28, 56);
      // Warm streetlight glow
      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.beginPath();
      ctx.arc(ROAD_LEFT - 12, y + 18, 12, 0, Math.PI * 2);
      ctx.arc(ROAD_RIGHT + 12, y + 88, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(ROAD_LEFT - 12, y + 18, 3, 0, Math.PI * 2);
      ctx.arc(ROAD_RIGHT + 12, y + 88, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Asphalt highway
    const roadGrad = ctx.createLinearGradient(ROAD_LEFT, 0, ROAD_RIGHT, 0);
    roadGrad.addColorStop(0, '#161c28');
    roadGrad.addColorStop(0.5, '#1f2937');
    roadGrad.addColorStop(1, '#161c28');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, H);

    // Curbs (alternating amber & slate)
    const segH = 40;
    const offset = game.roadScroll % (segH * 2);
    for (let y = -segH * 2 + offset; y < H + segH; y += segH) {
      const idx = Math.floor((y - offset) / segH);
      ctx.fillStyle = idx % 2 === 0 ? '#f59e0b' : '#334155';
      ctx.fillRect(ROAD_LEFT - 6, y, 6, segH);
      ctx.fillRect(ROAD_RIGHT, y, 6, segH);
    }

    // Dashed lane dividers
    ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
    for (let lane = 1; lane < LANE_COUNT; lane++) {
      const lx = ROAD_LEFT + LANE_WIDTH * lane - 2.5;
      for (let y = -80 + game.roadScroll; y < H + 80; y += 80) {
        ctx.fillRect(lx, y, 5, 42);
      }
    }

    // Speed lines during Nitro
    if (game.nitroTimer > 0) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.38)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const sx = ROAD_LEFT + Math.random() * ROAD_WIDTH;
        const sy = Math.random() * H;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 42);
        ctx.stroke();
      }
    }
  }

  function drawCar(x, y, w, h, body, roof, stripe, isPlayer, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    roundRect(-w / 2 + 3, -h / 2 + 6, w, h, 11);
    ctx.fill();

    // Player headlights beam
    if (isPlayer) {
      const beam = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 - 115);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(-w * 0.36, -h / 2 + 4);
      ctx.lineTo(-w * 0.85, -h / 2 - 115);
      ctx.lineTo(w * 0.85, -h / 2 - 115);
      ctx.lineTo(w * 0.36, -h / 2 + 4);
      ctx.closePath();
      ctx.fill();

      // Exhaust nitro flame
      if (game.nitroTimer > 0) {
        const fh = 18 + Math.random() * 18;
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(-9, h / 2 - 2);
        ctx.lineTo(0, h / 2 + fh);
        ctx.lineTo(9, h / 2 - 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Wheels
    ctx.fillStyle = '#090b10';
    ctx.fillRect(-w / 2 - 3, -h / 2 + 12, 5, 16);
    ctx.fillRect(w / 2 - 2, -h / 2 + 12, 5, 16);
    ctx.fillRect(-w / 2 - 3, h / 2 - 28, 5, 16);
    ctx.fillRect(w / 2 - 2, h / 2 - 28, 5, 16);

    // Body
    ctx.fillStyle = body;
    roundRect(-w / 2, -h / 2, w, h, 11);
    ctx.fill();

    // Racing stripe
    ctx.fillStyle = stripe;
    ctx.fillRect(-4, -h / 2 + 2, 8, h - 4);

    // Windshield & Cabin
    ctx.fillStyle = '#0f172a';
    roundRect(-w * 0.36, -h * 0.24, w * 0.72, h * 0.44, 7);
    ctx.fill();
    ctx.fillStyle = roof;
    roundRect(-w * 0.3, -h * 0.08, w * 0.6, h * 0.22, 5);
    ctx.fill();

    // Lights
    if (isPlayer) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-w / 2 + 6, -h / 2 + 2, 10, 4);
      ctx.fillRect(w / 2 - 16, -h / 2 + 2, 10, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-w / 2 + 6, h / 2 - 5, 10, 4);
      ctx.fillRect(w / 2 - 16, h / 2 - 5, 10, 4);
    } else {
      // Traffic cars face down slightly or show rear brake lights cleanly
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-w / 2 + 6, h / 2 - 5, 10, 4);
      ctx.fillRect(w / 2 - 16, h / 2 - 5, 10, 4);
    }

    ctx.restore();
  }

  function drawCoins() {
    game.coins.forEach((coin) => {
      const pulse = 0.65 + 0.35 * Math.abs(Math.cos(coin.spin));
      ctx.save();
      ctx.translate(coin.x, coin.y);
      if (coin.kind === 'nitro') {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, coin.r + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(0, 0, coin.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#082f49';
        ctx.font = 'bold 14px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', 0, 1);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(0, 0, coin.r * pulse, coin.r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawGates() {
    game.gates.forEach((g) => {
      for (let lane = 0; lane < LANE_COUNT; lane++) {
        const x = ROAD_LEFT + LANE_WIDTH * lane + 5;
        const w = LANE_WIDTH - 10;
        const y = g.y - g.h / 2;

        let bg = 'rgba(15, 23, 42, 0.9)';
        let border = '#22d3ee';
        if (g.resolved && lane === g.flashLane) {
          bg = g.flashGood ? 'rgba(16, 185, 129, 0.9)' : 'rgba(244, 63, 94, 0.9)';
          border = g.flashGood ? '#a7f3d0' : '#fecdd3';
        } else if (g.resolved && lane === g.question.answerIndex) {
          bg = 'rgba(16, 185, 129, 0.55)';
          border = '#34d399';
        }

        ctx.fillStyle = bg;
        roundRect(x, y, w, g.h, 12);
        ctx.fill();
        ctx.strokeStyle = border;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Answer text auto-fit cleanly inside lane gate
        const label = g.question.options[lane];
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fontSize = label.length > 11 ? 13 : label.length > 7 ? 15 : 20;
        ctx.font = `800 ${fontSize}px ui-monospace, Menlo, Consolas, monospace`;
        ctx.fillText(label, x + w / 2, g.y, w - 10);
      }
    });
  }

  function render() {
    ctx.save();
    if (game.shake > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * game.shake * 2,
        (Math.random() - 0.5) * game.shake * 2
      );
    }

    drawRoad();
    drawGates();
    drawCoins();

    game.traffic.forEach((c) => {
      drawCar(c.x, c.y, c.w, c.h, c.palette.body, c.palette.roof, c.palette.stripe, false, 0);
    });

    // Blink player car briefly after taking damage
    const visible = game.invulnTimer <= 0 || Math.floor(game.invulnTimer * 12) % 2 === 0;
    if (visible) {
      drawCar(
        game.player.x,
        game.player.y,
        game.player.w,
        game.player.h,
        '#f59e0b',
        '#92400e',
        '#fef3c7',
        true,
        game.player.tilt
      );
    }

    // Particles
    game.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    // Floating score popups
    game.popups.forEach((pop) => {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = '800 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d16';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    });
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // ---------- 5. Events & Main Loop ----------
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      steer(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      steer(1);
    } else if (e.code === 'Space') {
      if (game.phase === 'playing') {
        e.preventDefault();
        activateNitro();
      }
    } else if (e.key === 'p' || e.key === 'P') {
      togglePause();
    } else if (e.key === 'Enter' && (game.phase === 'menu' || game.phase === 'gameover')) {
      window.TurboAudio.unlock();
      resetRun();
    }
  });

  // Mobile buttons
  $('btnLeft').addEventListener('pointerdown', (e) => { e.preventDefault(); window.TurboAudio.unlock(); steer(-1); });
  $('btnRight').addEventListener('pointerdown', (e) => { e.preventDefault(); window.TurboAudio.unlock(); steer(1); });
  $('btnNitro').addEventListener('pointerdown', (e) => { e.preventDefault(); window.TurboAudio.unlock(); activateNitro(); });

  // Swipe steering directly on canvas
  let touchStartX = null;
  canvas.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 28) steer(dx > 0 ? 1 : -1);
    touchStartX = null;
  }, { passive: true });

  // Mode & Speed pickers
  document.querySelectorAll('#modeChips .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#modeChips .chip').forEach((b) => b.classList.toggle('active', b === btn));
      game.mode = btn.dataset.mode;
    });
  });

  document.querySelectorAll('#speedChips .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#speedChips .chip').forEach((b) => b.classList.toggle('active', b === btn));
      game.speedPreset = btn.dataset.speed;
    });
  });

  // UI buttons
  $('startBtn').addEventListener('click', () => { window.TurboAudio.unlock(); resetRun(); });
  $('playAgainBtn').addEventListener('click', () => { window.TurboAudio.unlock(); resetRun(); });
  $('resumeBtn').addEventListener('click', togglePause);
  $('pauseBtn').addEventListener('click', togglePause);

  function goToMenu() {
    game.phase = 'menu';
    quizBanner.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    updateStartBestStrip();
  }
  $('restartFromPauseBtn').addEventListener('click', goToMenu);
  $('menuBtn').addEventListener('click', goToMenu);

  soundBtn.addEventListener('click', () => {
    const nextMuted = !window.TurboAudio.isMuted();
    window.TurboAudio.setMuted(nextMuted);
    soundBtn.textContent = nextMuted ? '🔇' : '🔊';
  });

  // Main requestAnimationFrame loop with clamped delta time (dt)
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  updateHUD();
  updateStartBestStrip();
  requestAnimationFrame(loop);
})();
