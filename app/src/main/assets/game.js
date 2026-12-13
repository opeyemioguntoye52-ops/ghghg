(function () {
  var LANES = [-2.75, 0, 2.75];
  var BASE_SPEED = 16.5;
  var MAX_SPEED = 39.0;
  var SPEED_ACCEL = 0.28;
  var GRAVITY = -36.0;
  var JUMP_VEL = 13.4;
  var SLIDE_DURATION = 0.68;

  var canvas = document.getElementById('game-canvas');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xd58a54, 0.0115);

  var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 360);

  var hemiLight = new THREE.HemisphereLight(0xffdfb0, 0x3b2c22, 0.92);
  scene.add(hemiLight);

  var sunLight = new THREE.DirectionalLight(0xffb469, 1.85);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 95;
  var d = 22;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);
  scene.add(sunLight.target);

  var world = new EkoWorld(scene);
  var runner = new EkoRunner(scene);
  var obstacles = new EkoObstacles(scene);
  var hawkers = new EkoHawkers(scene);
  var collectibles = new EkoCollectibles(scene);
  var chaser = new EkoChaser(scene);

  // Dust & Water Splash particle pool
  var particleCount = 42;
  var particles = [];
  var pGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
  var dustMat = new THREE.MeshBasicMaterial({ color: 0xd6b088, transparent: true, opacity: 0.72 });
  var splashMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });

  for (var p = 0; p < particleCount; p++) {
    var pm = new THREE.Mesh(pGeo, dustMat);
    pm.visible = false;
    scene.add(pm);
    particles.push({ mesh: pm, vx: 0, vy: 0, vz: 0, life: 0 });
  }

  function spawnParticles(x, y, z, count, isWater) {
    var spawned = 0;
    for (var i = 0; i < particles.length && spawned < count; i++) {
      var dp = particles[i];
      if (dp.life <= 0) {
        dp.life = 0.36 + Math.random() * 0.25;
        dp.mesh.material = isWater ? splashMat : dustMat;
        dp.mesh.visible = true;
        dp.mesh.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.12, z + (Math.random() - 0.5) * 0.3);
        dp.vx = (Math.random() - 0.5) * (isWater ? 3.2 : 2.4);
        dp.vy = (isWater ? 1.5 : 0.9) + Math.random() * 1.9;
        dp.vz = (Math.random() - 0.5) * 2.2;
        spawned++;
      }
    }
  }

  function updateParticles(dt) {
    for (var i = 0; i < particles.length; i++) {
      var dp = particles[i];
      if (dp.life > 0) {
        dp.life -= dt;
        dp.mesh.position.x += dp.vx * dt;
        dp.mesh.position.y += dp.vy * dt;
        dp.mesh.position.z += dp.vz * dt;
        dp.vy -= 5.0 * dt;
        var s = Math.max(0.01, dp.life * 2.4);
        dp.mesh.scale.set(s, s, s);
        if (dp.life <= 0) {
          dp.mesh.visible = false;
        }
      }
    }
  }

  // Game State
  var mode = 'IDLE'; // IDLE | RUNNING | PAUSED | GAME_OVER
  var laneIndex = 1;
  var playerX = 0;
  var playerY = 0;
  var playerZ = 0;
  var velY = 0;
  var isJumping = false;
  var isSliding = false;
  var slideTimer = 0;
  var baseSpeed = BASE_SPEED;
  var distanceMeters = 0;
  var score = 0;
  var nairaCount = 0;
  var nextMilestone = 250;
  var crashShake = 0;
  var nearMissShake = 0;
  var comboCount = 0;
  var comboResetTimer = 0;
  var lastHudPush = 0;

  var PIDGIN_CALLOUTS = [
    'SHARP GUY!',
    'ODOGWU!',
    'NO GREE FOR ANYBODY!',
    'E CHOKE!',
    'CORRECT!'
  ];

  // Power-Up & Chaser State
  var waterTimer = 0;
  var multiplierTimer = 0;
  var okadaTimer = 0;
  var graceTimer = 0;
  var stumbleTimer = 0;

  function emitBanner(text, kind) {
    if (window.EkoBridge && typeof window.EkoBridge.onEventBanner === 'function') {
      window.EkoBridge.onEventBanner(text, kind);
    }
  }

  function emitPidgin(text, kind) {
    if (window.EkoBridge && typeof window.EkoBridge.onPidginCallout === 'function') {
      window.EkoBridge.onPidginCallout(text, kind || 'COMBO');
    }
  }

  function notifyAndroid(force) {
    var now = performance.now();
    if (!force && now - lastHudPush < 55) return;
    lastHudPush = now;
    if (window.EkoBridge && typeof window.EkoBridge.onGameState === 'function') {
      var mult = multiplierTimer > 0 ? 2 : 1;
      var effectiveSpeed = getEffectiveSpeed();
      window.EkoBridge.onGameState(
        Math.floor(distanceMeters),
        Math.floor(score),
        nairaCount,
        Math.round(effectiveSpeed * 3.6),
        mult,
        Math.ceil(waterTimer),
        Math.ceil(multiplierTimer),
        Math.ceil(okadaTimer),
        Math.ceil(chaser.getTimeLeft()),
        chaser.getLabel(),
        mode
      );
    }
  }

  function getEffectiveSpeed() {
    var s = baseSpeed;
    if (okadaTimer > 0) s += 13.0;
    else if (waterTimer > 0) s += 8.0;
    if (stumbleTimer > 0) s *= 0.72;
    return s;
  }

  function resetRun() {
    laneIndex = 1;
    playerX = 0;
    playerY = 0;
    playerZ = 0;
    velY = 0;
    isJumping = false;
    isSliding = false;
    slideTimer = 0;
    baseSpeed = BASE_SPEED;
    distanceMeters = 0;
    score = 0;
    nairaCount = 0;
    nextMilestone = 250;
    crashShake = 0;
    nearMissShake = 0;
    comboCount = 0;
    comboResetTimer = 0;

    waterTimer = 0;
    multiplierTimer = 0;
    okadaTimer = 0;
    graceTimer = 0;
    stumbleTimer = 0;

    world.reset();
    obstacles.reset();
    hawkers.reset();
    collectibles.reset();
    chaser.reset();
    runner.reset();
  }

  function startRun() {
    EkoAudio.unlock();
    resetRun();
    mode = 'RUNNING';
    EkoAudio.updateGrooveSpeed(true, baseSpeed);
    notifyAndroid(true);
  }

  function pauseRun() {
    if (mode === 'RUNNING') {
      mode = 'PAUSED';
      EkoAudio.updateGrooveSpeed(false, 0);
      notifyAndroid(true);
    }
  }

  function resumeRun() {
    if (mode === 'PAUSED') {
      EkoAudio.unlock();
      mode = 'RUNNING';
      lastTime = performance.now();
      EkoAudio.updateGrooveSpeed(true, getEffectiveSpeed());
      notifyAndroid(true);
    }
  }

  function triggerAction(action) {
    EkoAudio.unlock();
    if (mode !== 'RUNNING') return;
    if (action === 'left') {
      if (laneIndex > 0) {
        laneIndex--;
        EkoAudio.playLaneSwitch();
      }
    } else if (action === 'right') {
      if (laneIndex < 2) {
        laneIndex++;
        EkoAudio.playLaneSwitch();
      }
    } else if (action === 'jump' && okadaTimer <= 0) {
      if (!isJumping) {
        isJumping = true;
        isSliding = false;
        slideTimer = 0;
        velY = JUMP_VEL;
        spawnParticles(playerX, 0, playerZ, 7, waterTimer > 0);
        EkoAudio.playJump();
      }
    } else if (action === 'slide' && okadaTimer <= 0) {
      if (isJumping) {
        velY = Math.min(velY, -22.0);
        isSliding = true;
        slideTimer = SLIDE_DURATION;
        spawnParticles(playerX, 0, playerZ + 0.3, 8, waterTimer > 0);
        EkoAudio.playSlide();
      } else if (!isSliding) {
        isSliding = true;
        slideTimer = SLIDE_DURATION;
        spawnParticles(playerX, 0, playerZ + 0.3, 9, waterTimer > 0);
        EkoAudio.playSlide();
      } else {
        slideTimer = Math.max(slideTimer, SLIDE_DURATION * 0.75);
      }
    }
  }

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    var key = e.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      e.preventDefault();
      triggerAction('left');
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      e.preventDefault();
      triggerAction('right');
    } else if (key === 'ArrowUp' || key === 'w' || key === 'W' || key === ' ') {
      e.preventDefault();
      if (mode === 'IDLE' || mode === 'GAME_OVER') {
        startRun();
      } else {
        triggerAction('jump');
      }
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      e.preventDefault();
      triggerAction('slide');
    } else if (key === 'Escape' || key === 'p' || key === 'P') {
      if (mode === 'RUNNING') pauseRun();
      else if (mode === 'PAUSED') resumeRun();
    }
  });

  var touchStartX = 0;
  var touchStartY = 0;
  var touchHandled = false;
  var SWIPE_THRESHOLD = 28;

  canvas.addEventListener('touchstart', function (e) {
    if (e.touches.length > 0) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchHandled = false;
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', function (e) {
    if (touchHandled || e.touches.length === 0) return;
    var dx = e.touches[0].clientX - touchStartX;
    var dy = e.touches[0].clientY - touchStartY;
    if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return;

    touchHandled = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      triggerAction(dx > 0 ? 'right' : 'left');
    } else {
      triggerAction(dy < 0 ? 'jump' : 'slide');
    }
  }, { passive: true });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  window.EkoGame = {
    start: startRun,
    pause: pauseRun,
    resume: resumeRun,
    restart: startRun,
    action: triggerAction,
    setMuted: function (m) {
      EkoAudio.setMuted(m);
      if (!m && mode === 'RUNNING') {
        EkoAudio.updateGrooveSpeed(true, getEffectiveSpeed());
      }
    }
  };

  function handleCrash() {
    mode = 'GAME_OVER';
    crashShake = 0.55;
    EkoAudio.playCrash();
    if (window.EkoBridge && typeof window.EkoBridge.onCrash === 'function') {
      window.EkoBridge.onCrash(
        Math.floor(distanceMeters),
        Math.floor(score),
        nairaCount,
        Math.round(getEffectiveSpeed() * 3.6)
      );
    }
    notifyAndroid(true);
  }

  var lastTime = performance.now();
  var idleBobTime = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (mode === 'RUNNING') {
      baseSpeed = Math.min(MAX_SPEED, baseSpeed + SPEED_ACCEL * dt);

      if (waterTimer > 0) {
        waterTimer = Math.max(0, waterTimer - dt);
        if (Math.random() < 0.72) {
          spawnParticles(playerX, playerY, playerZ + 0.35, 2, true);
        }
      }
      if (multiplierTimer > 0) multiplierTimer = Math.max(0, multiplierTimer - dt);
      if (okadaTimer > 0) {
        okadaTimer = Math.max(0, okadaTimer - dt);
        EkoAudio.playEngineRumble(0.28);
        var safeL = obstacles.getSafeLaneNear(playerZ - 14);
        if (safeL !== laneIndex) {
          laneIndex = safeL;
        }
        if (okadaTimer <= 0) {
          graceTimer = 1.4;
          emitBanner('OKADA DROP-OFF!', 'INFO');
        }
      }
      if (graceTimer > 0) graceTimer = Math.max(0, graceTimer - dt);
      if (stumbleTimer > 0) stumbleTimer = Math.max(0, stumbleTimer - dt);
      if (nearMissShake > 0) nearMissShake = Math.max(0, nearMissShake - dt * 1.15);
      if (comboResetTimer > 0) {
        comboResetTimer -= dt;
        if (comboResetTimer <= 0) comboCount = 0;
      }

      var speed = getEffectiveSpeed();
      EkoAudio.updateGrooveSpeed(true, speed);

      var dz = speed * dt;
      playerZ -= dz;
      distanceMeters += dz;

      var mult = multiplierTimer > 0 ? 2 : 1;
      score += dz * mult;

      if (distanceMeters >= nextMilestone) {
        nextMilestone += 250;
        EkoAudio.playMilestone();
        emitPidgin('NO GREE FOR ANYBODY!', 'MILESTONE');
      }

      var targetX = LANES[laneIndex];
      playerX = THREE.MathUtils.lerp(playerX, targetX, Math.min(1, dt * (okadaTimer > 0 ? 11.5 : 15.5)));

      if (isJumping) {
        velY += GRAVITY * dt;
        playerY += velY * dt;
        if (playerY <= 0) {
          playerY = 0;
          velY = 0;
          isJumping = false;
          spawnParticles(playerX, 0, playerZ, 8, waterTimer > 0);
        }
      }

      if (isSliding) {
        slideTimer -= dt;
        if (!isJumping) {
          spawnParticles(playerX, 0, playerZ + 0.35, 2, waterTimer > 0);
        }
        if (slideTimer <= 0) {
          isSliding = false;
        }
      }

      runner.updateAnimation(dt, {
        x: playerX,
        y: playerY,
        z: playerZ,
        speed: speed,
        targetLaneX: targetX,
        isJumping: isJumping,
        isSliding: isSliding,
        isCrashed: false,
        isIdle: false,
        isRunning: true,
        isOnOkada: okadaTimer > 0,
        isWaterBoost: waterTimer > 0,
        isStumbling: stumbleTimer > 0
      });

      world.update(dt, speed, playerZ);
      updateParticles(dt);

      // Hawkers Close Call! +50 + Pidgin callout!
      hawkers.update(dt, playerX, playerY, playerZ, function () {
        var bonus = 50 * mult;
        score += bonus;
        comboCount++;
        comboResetTimer = 4.0;
        nearMissShake = Math.max(nearMissShake, 0.16);
        EkoAudio.playCloseCall();
        emitBanner('CLOSE CALL! +' + bonus, 'CLOSE_CALL');
        emitPidgin(PIDGIN_CALLOUTS[comboCount % PIDGIN_CALLOUTS.length], 'CLOSE_CALL');
      });

      // Collectibles & Power-Ups
      collectibles.update(dt, playerX, playerY, playerZ, okadaTimer > 0, function (kind) {
        if (kind === 'NAIRA_NOTE') {
          nairaCount += 1;
          score += 25 * mult;
          comboCount++;
          comboResetTimer = 3.2;
          EkoAudio.playCollect(true);
          if (comboCount > 0 && comboCount % 6 === 0) {
            emitPidgin(PIDGIN_CALLOUTS[(comboCount / 6) % PIDGIN_CALLOUTS.length | 0], 'COMBO');
          }
        } else if (kind === 'GOLD_COIN') {
          score += 10 * mult;
          EkoAudio.playCollect(false);
        } else if (kind === 'PURE_WATER') {
          waterTimer = 7.0;
          EkoAudio.playPowerUp();
          emitBanner('PURE WATER BOOST! INVINCIBLE', 'WATER');
          emitPidgin('SHARP GUY!', 'WATER');
        } else if (kind === 'GALA_LACASERA') {
          multiplierTimer = 15.0;
          EkoAudio.playPowerUp();
          emitBanner('GALA & LA CASERA! 2X SCORE', 'MULTIPLIER');
          emitPidgin('ODOGWU!', 'MULTIPLIER');
        } else if (kind === 'OKADA_EXPRESS') {
          okadaTimer = 8.0;
          isJumping = false;
          isSliding = false;
          playerY = 0;
          velY = 0;
          EkoAudio.playPowerUp();
          EkoAudio.playEngineRumble(0.45);
          emitBanner('OKADA EXPRESS RIDE! 8s', 'OKADA');
          emitPidgin('NO GREE FOR ANYBODY!', 'OKADA');
        }
      });

      // Obstacles + Near-Miss Camera Shake & Danfo Horn!
      var isInvincible = waterTimer > 0 || okadaTimer > 0 || graceTimer > 0;
      var hitResult = obstacles.update(
        dt,
        speed,
        playerZ,
        runner.getHitbox({
          x: playerX,
          y: playerY,
          z: playerZ,
          isSliding: isSliding
        }),
        isInvincible,
        function (zPos, safeLane, rowItems) {
          collectibles.spawnForRow(zPos, safeLane, rowItems);
        },
        function (nearObs) {
          nearMissShake = Math.max(nearMissShake, 0.2);
          if (nearObs.type.indexOf('DANFO') === 0) {
            EkoAudio.playDanfoHorn();
          } else {
            EkoAudio.playEngineRumble(0.24);
          }
          comboCount++;
          comboResetTimer = 3.5;
          if (comboCount % 3 === 0) {
            var bonus = 25 * mult;
            score += bonus;
            emitPidgin(PIDGIN_CALLOUTS[comboCount % PIDGIN_CALLOUTS.length] + ' +' + bonus, 'CLOSE_CALL');
          }
        }
      );

      if (hitResult) {
        if (hitResult.kind === 'FATAL') {
          if (chaser.isActive()) chaser.lunge();
          handleCrash();
        } else {
          if (chaser.isActive()) {
            chaser.lunge();
            emitBanner('CAUGHT BY ' + chaser.getLabel() + '!', 'DANGER');
            handleCrash();
          } else {
            stumbleTimer = 0.45;
            graceTimer = 0.85;
            crashShake = 0.35;
            var who = chaser.trigger();
            EkoAudio.playStumble();
            emitBanner(
              who === 'LASTMA' ? 'STUMBLED! OUTRUN LASTMA!' : 'STUMBLED! OUTRUN AGBERO!',
              'DANGER'
            );
          }
        }
      }

      chaser.update(dt, playerX, playerZ, speed);
      notifyAndroid(false);
    } else if (mode === 'IDLE') {
      idleBobTime += dt;
      runner.updateAnimation(dt, {
        x: 0,
        y: 0,
        z: 0,
        speed: BASE_SPEED,
        targetLaneX: 0,
        isJumping: false,
        isSliding: false,
        isCrashed: false,
        isIdle: true,
        isRunning: false
      });
    } else if (mode === 'GAME_OVER') {
      crashShake = Math.max(0, crashShake - dt * 1.4);
      runner.updateAnimation(dt, {
        x: playerX,
        y: playerY,
        z: playerZ,
        speed: 0,
        targetLaneX: LANES[laneIndex],
        isJumping: false,
        isSliding: false,
        isCrashed: true,
        isIdle: false,
        isRunning: false
      });
      chaser.update(dt, playerX, playerZ, 0);
      updateParticles(dt);
    }

    sunLight.position.set(playerX - 18, 18, playerZ - 26);
    sunLight.target.position.set(playerX, 0, playerZ - 12);

    var totalShake = Math.max(crashShake, nearMissShake);
    var shakeX = totalShake > 0 ? (Math.random() - 0.5) * totalShake * 0.85 : 0;
    var shakeY = totalShake > 0 ? (Math.random() - 0.5) * totalShake * 0.65 : 0;

    var camOffsetX = mode === 'IDLE' ? Math.sin(idleBobTime * 0.45) * 0.65 + 0.55 : playerX * 0.72 + 0.45;
    var camTargetY = 2.38 + playerY * 0.52 - (isSliding ? 0.35 : 0);
    var camTargetZ = playerZ + 4.75;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, camOffsetX, Math.min(1, dt * 10)) + shakeX;
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, camTargetY, Math.min(1, dt * 9)) + shakeY;
    camera.position.z = camTargetZ;

    var effSpeed = getEffectiveSpeed();
    var targetFov = mode === 'RUNNING' ? 59 + Math.min(15, ((effSpeed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 11) : 58;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 5));
      camera.updateProjectionMatrix();
    }

    var lookX = playerX * 0.55;
    var lookY = 1.45 + playerY * 0.42;
    var lookZ = playerZ - 14.5;
    camera.lookAt(lookX, lookY, lookZ);

    renderer.render(scene, camera);
  }

  notifyAndroid(true);
  requestAnimationFrame(animate);
})();
