
(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const $ = (id) => document.getElementById(id);

  const scoreEl = $('score');
  const bestEl = $('best');
  const livesEl = $('lives');
  const waveEl = $('wave');

  const overlay = $('overlay');
  const overlayTitle = $('overlayTitle');
  const overlayText = $('overlayText');
  const startBtn = $('startBtn');
  const gameStatus = $('gameStatus');

  const W = canvas.width;
  const H = canvas.height;

  const keys = new Set();

  let state = 'ready';
  let score = 0;
  let lives = 3;
  let wave = 1;
  let elapsed = 0;
  let lastTime = 0;

  let best = Number(
    localStorage.getItem('spaceSurvivalBest') || 0
  );

  let player;
  let bullets = [];
  let rocks = [];
  let enemies = [];
  let particles = [];
  let stars = [];

  let rockTimer = 0;
  let enemyTimer = 0;
  let shotTimer = 0;
  let invulnerable = 0;

  bestEl.textContent = String(best).padStart(6, '0');

  // 建立背景星空
  for (let i = 0; i < 95; i++) {
    stars.push({
      x: Math.random() * W,
      y: Math.random() * H,
      size: Math.random() * 1.7 + 0.3,
      speed: Math.random() * 25 + 10
    });
  }

  // 重設遊戲
  function reset() {
    score = 0;
    lives = 3;
    wave = 1;
    elapsed = 0;

    bullets = [];
    rocks = [];
    enemies = [];
    particles = [];

    rockTimer = 0.5;
    enemyTimer = 3;
    shotTimer = 0;
    invulnerable = 1.5;

    player = {
      x: W / 2,
      y: H - 85,
      r: 15,
      speed: 310
    };

    updateHud();
  }

  // 更新資訊
  function updateHud() {
    scoreEl.textContent = String(score).padStart(6, '0');

    livesEl.textContent = lives > 0
      ? '♥ '.repeat(lives).trim()
      : '—';

    waveEl.textContent = String(wave).padStart(2, '0');

    if (score > best) {
      best = score;

      bestEl.textContent = String(best).padStart(6, '0');

      localStorage.setItem(
        'spaceSurvivalBest',
        best
      );
    }
  }

  // 開始遊戲
  function start() {
    reset();

    state = 'playing';

    overlay.classList.add('hidden');

    gameStatus.textContent = '任務進行中';

    startBtn.textContent = '重新開始';

    lastTime = performance.now();

    requestAnimationFrame(loop);
  }

  // 暫停與繼續
  function pause() {
    if (state === 'playing') {
      state = 'paused';

      gameStatus.textContent = '已暫停';

      showOverlay(
        '任務暫停中',
        '按下繼續即可回到戰場。',
        '繼續遊戲'
      );

    } else if (state === 'paused') {
      state = 'playing';

      overlay.classList.add('hidden');

      gameStatus.textContent = '任務進行中';

      lastTime = performance.now();

      requestAnimationFrame(loop);
    }
  }

  // 顯示遊戲提示
  function showOverlay(title, message, buttonText) {
    overlayTitle.textContent = title;
    overlayText.textContent = message;
    startBtn.textContent = buttonText;

    overlay.classList.remove('hidden');
  }

  // 遊戲結束
  function endGame() {
    state = 'over';

    gameStatus.textContent = '任務結束';

    showOverlay(
      '任務結束',
      `最終分數：${score}。最高紀錄：${best}。再次出發，挑戰更高分數！`,
      '再玩一次'
    );
  }

  // 粒子爆炸效果
  function burst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * 150 + 35;

      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.35 + Math.random() * 0.5,
        max: 0.85,
        color
      });
    }
  }

  // 生成隕石
  function spawnRock() {
    const r = 12 + Math.random() * 19;

    rocks.push({
      x: r + Math.random() * (W - r * 2),
      y: -r,
      r,
      speed: 90 + Math.random() * 75 + wave * 10,
      spin: Math.random() * 6,
      rot: Math.random() * 6
    });
  }

  // 生成敵人
  function spawnEnemy() {
    enemies.push({
      x: 50 + Math.random() * (W - 100),
      y: -30,
      r: 17,
      speed: 75 + wave * 7,
      phase: Math.random() * 6,
      fire: 2 + Math.random() * 2
    });
  }

  // 發射子彈
  function shoot() {
    bullets.push({
      x: player.x,
      y: player.y - 18,
      vy: -480
    });
  }

  // 玩家受到傷害
  function hitPlayer() {
    if (invulnerable > 0 || state !== 'playing') {
      return;
    }

    lives--;

    invulnerable = 1.4;

    burst(player.x, player.y, '#ff708b', 18);

    updateHud();

    if (lives <= 0) {
      endGame();
    }
  }

  // 遊戲邏輯更新
  function update(dt) {
    elapsed += dt;

    const nextWave = Math.floor(elapsed / 20) + 1;

    if (nextWave !== wave) {
      wave = nextWave;
      updateHud();
    }

    // 星空移動
    stars.forEach(s => {
      s.y += s.speed * dt;

      if (s.y > H) {
        s.y = 0;
        s.x = Math.random() * W;
      }
    });

    if (invulnerable > 0) {
      invulnerable -= dt;
    }

    // 玩家移動
    let dx = 0;
    let dy = 0;

    if (keys.has('ArrowLeft') || keys.has('a')) dx--;
    if (keys.has('ArrowRight') || keys.has('d')) dx++;
    if (keys.has('ArrowUp') || keys.has('w')) dy--;
    if (keys.has('ArrowDown') || keys.has('s')) dy++;

    const len = Math.hypot(dx, dy) || 1;

    player.x = Math.max(
      20,
      Math.min(W - 20, player.x + dx / len * player.speed * dt)
    );

    player.y = Math.max(
      25,
      Math.min(H - 25, player.y + dy / len * player.speed * dt)
    );

    // 射擊
    shotTimer -= dt;

    if (keys.has(' ') && shotTimer <= 0) {
      shoot();
      shotTimer = 0.22;
    }

    // 隕石與敵人生成
    rockTimer -= dt;
    enemyTimer -= dt;

    if (rockTimer <= 0) {
      spawnRock();

      rockTimer = Math.max(
        0.28,
        0.9 - wave * 0.055
      ) + Math.random() * 0.35;
    }

    if (enemyTimer <= 0) {
      spawnEnemy();

      enemyTimer = Math.max(
        1.4,
        4.5 - wave * 0.18
      );
    }

    // 子彈移動
    bullets.forEach(b => {
      b.y += b.vy * dt;
    });

    bullets = bullets.filter(b => b.y > -15);

    // 隕石移動
    rocks.forEach(r => {
      r.y += r.speed * dt;
      r.rot += dt;
    });

    // 敵人移動
    enemies.forEach(e => {
      e.y += e.speed * dt;
      e.phase += dt * 2;
      e.x += Math.sin(e.phase) * 55 * dt;
    });

    rocks = rocks.filter(r => r.y < H + 40);
    enemies = enemies.filter(e => e.y < H + 40);

    // 隕石碰撞
    for (let i = rocks.length - 1; i >= 0; i--) {
      const r = rocks[i];

      if (
        Math.hypot(
          r.x - player.x,
          r.y - player.y
        ) < r.r + player.r - 4
      ) {
        rocks.splice(i, 1);

        hitPlayer();

        if (state !== 'playing') return;
      }
    }

    // 敵人碰撞與射擊判定
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];

      if (
        Math.hypot(
          e.x - player.x,
          e.y - player.y
        ) < e.r + player.r
      ) {
        enemies.splice(i, 1);

        hitPlayer();

        if (state !== 'playing') return;

        continue;
      }

      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];

        if (
          Math.hypot(
            e.x - b.x,
            e.y - b.y
          ) < e.r + 5
        ) {
          enemies.splice(i, 1);
          bullets.splice(j, 1);

          score += 100;

          burst(e.x, e.y, '#a88aff', 16);

          updateHud();

          break;
        }
      }
    }

    // 粒子效果
    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.vx *= 0.98;
      p.vy *= 0.98;

      p.life -= dt;
    });

    particles = particles.filter(p => p.life > 0);
  }

  // 繪製飛船
  function drawShip() {
    if (
      invulnerable > 0 &&
      Math.floor(invulnerable * 12) % 2 === 0
    ) {
      return;
    }

    ctx.save();

    ctx.translate(player.x, player.y);

    ctx.fillStyle = '#58e0e8';
    ctx.shadowColor = '#58e0e8';
    ctx.shadowBlur = 18;

    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(15, 15);
    ctx.lineTo(0, 9);
    ctx.lineTo(-15, 15);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = '#dffcff';

    ctx.beginPath();
    ctx.ellipse(0, -3, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f6a75e';

    ctx.beginPath();
    ctx.moveTo(-5, 13);
    ctx.lineTo(0, 25 + Math.random() * 7);
    ctx.lineTo(5, 13);
    ctx.fill();

    ctx.restore();
  }

  // 繪製遊戲畫面
  function draw() {
    ctx.clearRect(0, 0, W, H);

    const bg = ctx.createLinearGradient(0, 0, 0, H);

    bg.addColorStop(0, '#091426');
    bg.addColorStop(1, '#060b16');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 星空
    stars.forEach(s => {
      ctx.fillStyle = `rgba(177,215,255,${0.25 + s.size * 0.2})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    });

    // 背景網格
    ctx.strokeStyle = 'rgba(89,153,200,.07)';
    ctx.lineWidth = 1;

    for (let x = 0; x < W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    for (let y = 0; y < H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 隕石
    rocks.forEach(r => {
      ctx.save();

      ctx.translate(r.x, r.y);
      ctx.rotate(r.rot);

      ctx.fillStyle = '#64748a';
      ctx.strokeStyle = '#a3b6ca';
      ctx.lineWidth = 2;

      ctx.beginPath();

      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;

        const rr = r.r * (
          0.78 + Math.sin(i * 4 + r.spin) * 0.18
        );

        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#405168';

      ctx.beginPath();
      ctx.arc(
        -r.r * 0.2,
        -r.r * 0.1,
        r.r * 0.22,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.restore();
    });

    // 敵方無人機
    enemies.forEach(e => {
      ctx.save();

      ctx.translate(e.x, e.y);

      ctx.shadowColor = '#a88aff';
      ctx.shadowBlur = 15;

      ctx.fillStyle = '#9b7ce8';

      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(-20, -8);
      ctx.lineTo(-8, -13);
      ctx.lineTo(0, -8);
      ctx.lineTo(8, -13);
      ctx.lineTo(20, -8);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;

      ctx.fillStyle = '#f4eaff';
      ctx.fillRect(-3, -5, 6, 5);

      ctx.restore();
    });

    // 子彈
    bullets.forEach(b => {
      ctx.fillStyle = '#7ffaff';
      ctx.shadowColor = '#58e0e8';
      ctx.shadowBlur = 12;

      ctx.fillRect(b.x - 2, b.y - 9, 4, 15);

      ctx.shadowBlur = 0;
    });

    // 爆炸粒子
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);

      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);

      ctx.globalAlpha = 1;
    });

    // 玩家飛船
    if (player) {
      drawShip();
    }

    ctx.fillStyle = 'rgba(170,204,238,.65)';
    ctx.font = '11px sans-serif';

    ctx.fillText(
      `SECTOR ${String(wave).padStart(2, '0')}`,
      18,
      25
    );
  }

  // 遊戲主循環
  function loop(now) {
    if (state !== 'playing') return;

    const dt = Math.min(
      (now - lastTime) / 1000,
      0.033
    );

    lastTime = now;

    update(dt);
    draw();

    if (state === 'playing') {
      requestAnimationFrame(loop);
    }
  }

  // 鍵盤控制
  window.addEventListener('keydown', e => {
    const k = e.key.length === 1
      ? e.key.toLowerCase()
      : e.key;

    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']
      .includes(e.key)
    ) {
      e.preventDefault();
    }

    keys.add(k);

    if (
      k === 'p' &&
      (state === 'playing' || state === 'paused')
    ) {
      pause();
    }
  });

  window.addEventListener('keyup', e => {
    const k = e.key.length === 1
      ? e.key.toLowerCase()
      : e.key;

    keys.delete(k);
  });

  // 切換視窗時暫停
  window.addEventListener('blur', () => {
    keys.clear();

    if (state === 'playing') {
      pause();
    }
  });

  // 開始按鈕
  startBtn.addEventListener('click', () => {
    if (state === 'paused') {
      pause();
    } else {
      start();
    }
  });

  // 初始化
  reset();
  draw();

})();
