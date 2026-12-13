window.EkoCollectibles = function (scene) {
  var LANES = [-2.75, 0, 2.75];

  var nairaTex = EkoTextures.createNairaNoteTexture();
  var nairaMat = new THREE.MeshStandardMaterial({
    map: nairaTex,
    roughness: 0.35,
    metalness: 0.1,
    emissive: new THREE.Color(0x0b4f23),
    emissiveIntensity: 0.35,
    side: THREE.DoubleSide
  });

  var coinMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.85,
    emissive: new THREE.Color(0x78350f),
    emissiveIntensity: 0.28
  });

  // Power-Up materials
  var waterSachetMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.88,
    roughness: 0.15
  });
  var galaPackMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0x7f1d1d),
    emissiveIntensity: 0.4,
    roughness: 0.4
  });
  var lacaseraBottleMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: new THREE.Color(0x14532d),
    emissiveIntensity: 0.45,
    roughness: 0.2
  });
  var okadaIconMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.65
  });
  var haloMatCyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  var haloMatGold = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  var haloMatOrange = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.5, side: THREE.DoubleSide });

  var nairaGeo = new THREE.BoxGeometry(0.62, 0.32, 0.03);
  var coinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14);

  function createCollectibleMesh(kind) {
    if (kind === 'NAIRA_NOTE') {
      var m = new THREE.Mesh(nairaGeo, nairaMat);
      return m;
    }
    if (kind === 'GOLD_COIN') {
      var c = new THREE.Mesh(coinGeo, coinMat);
      c.rotation.x = Math.PI / 2;
      return c;
    }
    if (kind === 'PURE_WATER') {
      var g = new THREE.Group();
      var sachet = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.2), waterSachetMat);
      g.add(sachet);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 8, 20), haloMatCyan);
      g.add(ring);
      return g;
    }
    if (kind === 'GALA_LACASERA') {
      var g2 = new THREE.Group();
      var gala = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 0.16), galaPackMat);
      gala.position.x = -0.17;
      gala.rotation.z = 0.12;
      g2.add(gala);
      var bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.68, 10), lacaseraBottleMat);
      bottle.position.x = 0.18;
      g2.add(bottle);
      var ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.04, 8, 20), haloMatGold);
      g2.add(ring2);
      return g2;
    }
    // OKADA_EXPRESS
    var g3 = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.78), okadaIconMat);
    body.position.y = 0.05;
    g3.add(body);
    [-0.3, 0.3].forEach(function (wz) {
      var w = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 6, 12), okadaIconMat);
      w.rotation.y = Math.PI / 2;
      w.position.set(0, -0.12, wz);
      g3.add(w);
    });
    var ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 8, 20), haloMatOrange);
    g3.add(ring3);
    return g3;
  }

  var items = [];
  var powerUpCooldown = 0;

  function addItem(kind, x, y, z) {
    var mesh = createCollectibleMesh(kind);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    items.push({
      kind: kind,
      mesh: mesh,
      x: x,
      y: y,
      baseY: y,
      z: z,
      phase: Math.random() * Math.PI * 2,
      collected: false
    });
  }

  // Called by obstacles.js each time a row spawns!
  function spawnForRow(zPos, safeLane, rowObstacles) {
    powerUpCooldown++;

    // 1. Place jump arcs over potholes/tyres/slabs or slide trails under overhead barriers
    var placedSpecial = false;
    for (var i = 0; i < rowObstacles.length; i++) {
      var obs = rowObstacles[i];
      if (obs.type === 'LAGOS_POTHOLE' || obs.type === 'STACKED_TYRES' || obs.type === 'DRAINAGE_SLAB') {
        // Arc of Naira notes & gold coins guiding the jump!
        addItem('GOLD_COIN', obs.x, 1.15, zPos + 2.4);
        addItem('NAIRA_NOTE', obs.x, 1.95, zPos);
        addItem('GOLD_COIN', obs.x, 1.15, zPos - 2.4);
        placedSpecial = true;
      } else if (obs.type === 'OVERHEAD_GANTRY' || obs.type === 'DANFO_TAILGATE' || obs.type === 'CHECKPOINT_BOOM') {
        // Low trail underneath the overhead barrier!
        addItem('GOLD_COIN', obs.x, 0.45, zPos + 1.8);
        addItem('NAIRA_NOTE', obs.x, 0.45, zPos);
        addItem('GOLD_COIN', obs.x, 0.45, zPos - 1.8);
        placedSpecial = true;
      }
    }

    // 2. Place Naira trail along lane-switch curve or Power-up in the guaranteed safeLane!
    var safeX = LANES[safeLane];
    if (powerUpCooldown >= 4 && Math.random() < 0.65) {
      powerUpCooldown = 0;
      var pRoll = Math.random();
      var pType = pRoll < 0.36 ? 'PURE_WATER' : (pRoll < 0.72 ? 'GALA_LACASERA' : 'OKADA_EXPRESS');
      addItem(pType, safeX, 0.95, zPos);
    } else if (!placedSpecial || Math.random() < 0.68) {
      var prevLane = typeof lastSafeLane === 'number' ? lastSafeLane : safeLane;
      var prevX = LANES[prevLane];
      for (var k = -2; k <= 2; k++) {
        var t = (k + 2) / 4; // 0..1 diagonal guide from previous safe lane to new safe lane
        var curveX = THREE.MathUtils.lerp(prevX, safeX, t);
        var kind = (k % 2 === 0) ? 'NAIRA_NOTE' : 'GOLD_COIN';
        addItem(kind, curveX, 0.78, zPos - k * 1.9);
      }
    }
    lastSafeLane = safeLane;
  }
  var lastSafeLane = 1;

  function update(dt, playerX, playerY, playerZ, magnetActive, onCollect) {
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.phase += dt * 3.8;

      var isPowerUp = it.kind === 'PURE_WATER' || it.kind === 'GALA_LACASERA' || it.kind === 'OKADA_EXPRESS';

      // Spin & hover
      it.mesh.rotation.y += dt * (isPowerUp ? 2.4 : 3.2);
      it.y = it.baseY + Math.sin(it.phase) * 0.12;

      // Magnetic pull during Okada Express Ride (or very short pull radius normally)
      var pullRadius = (magnetActive && !isPowerUp) ? 6.5 : 1.15;
      var dx = playerX - it.x;
      var dy = (playerY + 0.85) - it.y;
      var dz = playerZ - it.z;
      var distSq = dx * dx + dy * dy + dz * dz;

      if (magnetActive && !isPowerUp && distSq < pullRadius * pullRadius) {
        it.x = THREE.MathUtils.lerp(it.x, playerX, Math.min(1, dt * 11));
        it.y = THREE.MathUtils.lerp(it.y, playerY + 0.85, Math.min(1, dt * 11));
        it.z = THREE.MathUtils.lerp(it.z, playerZ, Math.min(1, dt * 11));
      }

      it.mesh.position.set(it.x, it.y, it.z);

      // Pickup check
      var pickupDist = isPowerUp ? 1.25 : 1.05;
      if (Math.abs(playerX - it.x) < pickupDist && Math.abs((playerY + 0.8) - it.y) < 1.25 && Math.abs(playerZ - it.z) < 1.2) {
        scene.remove(it.mesh);
        items.splice(i, 1);
        if (onCollect) onCollect(it.kind);
        continue;
      }

      if (it.z > playerZ + 14) {
        scene.remove(it.mesh);
        items.splice(i, 1);
      }
    }
  }

  function reset() {
    for (var i = 0; i < items.length; i++) {
      scene.remove(items[i].mesh);
    }
    items.length = 0;
    powerUpCooldown = 0;
  }

  return {
    spawnForRow: spawnForRow,
    update: update,
    reset: reset
  };
};
