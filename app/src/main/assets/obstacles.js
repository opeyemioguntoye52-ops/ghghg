window.EkoObstacles = function (scene) {
  var LANES = [-2.75, 0, 2.75];

  var barrierTex = EkoTextures.createConcreteBarrierTextures();
  var danfoTex = EkoTextures.createDanfoTexture();
  var boomTex = EkoTextures.createBoomBarrierTexture();
  var potholeTex = EkoTextures.createPotholeTexture();
  var gantrySignTex = EkoTextures.createGantrySignTexture('LOW CLEARANCE', 'SLIDE UNDER  ↓   •   LAGOS EXP.', '#b91c1c');
  var plateTexA = EkoTextures.createLicensePlateTexture('KJA-482XY');
  var plateTexB = EkoTextures.createLicensePlateTexture('APP-917EG');

  var lowBarrierMat = new THREE.MeshStandardMaterial({
    map: barrierTex.map,
    bumpMap: barrierTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.78
  });

  var concreteSlabMat = new THREE.MeshStandardMaterial({ color: 0x6b675f, roughness: 0.92, metalness: 0.05 });
  var rebarMat = new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.7, metalness: 0.6 });
  var hazardOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
  var whiteReflectiveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, emissive: 0x222222 });
  var hazardRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, emissive: 0x550000 });
  var steelBeamMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 });
  var boomMat = new THREE.MeshStandardMaterial({ map: boomTex, roughness: 0.45, metalness: 0.25 });
  var darkGlassMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2, metalness: 0.65 });
  var tireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.92 });
  var wheelRimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.7 });
  var danfoMat = new THREE.MeshStandardMaterial({ map: danfoTex, roughness: 0.52, metalness: 0.14 });
  var kekeCanopyMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.88 });
  var kekeYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.15 });
  var okadaFrameMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.4 });
  var riderVestMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.6, emissive: 0x2a4405, emissiveIntensity: 0.3 });
  var helmetMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.3 });
  var taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  var headlightMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  var headlightGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.24, depthWrite: false });
  var roofRackMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.6 });
  var potholeMat = new THREE.MeshStandardMaterial({ map: potholeTex, roughness: 0.35, metalness: 0.15 });
  var plateMatA = new THREE.MeshBasicMaterial({ map: plateTexA });
  var plateMatB = new THREE.MeshBasicMaterial({ map: plateTexB });

  // 1. DANFO BUSES (Two black stripes, roof rack, tilted side mirrors, license plates, parked hazard triangle)
  function buildDanfoBus(variant) {
    var g = new THREE.Group();
    var isOncoming = variant === 'DANFO_ONCOMING';
    var isParked = variant === 'DANFO_PARKED';

    var body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.72, 4.45), danfoMat);
    body.position.y = 1.16;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Front & Rear windshields
    var rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.56, 0.06), darkGlassMat);
    rearWindow.position.set(0, 1.54, 2.23);
    g.add(rearWindow);

    var frontWindow = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.6, 0.06), darkGlassMat);
    frontWindow.position.set(0, 1.54, -2.23);
    g.add(frontWindow);

    // Bumpers
    var rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.18), steelBeamMat);
    rearBumper.position.set(0, 0.4, 2.24);
    g.add(rearBumper);

    var frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.18), steelBeamMat);
    frontBumper.position.set(0, 0.4, -2.24);
    g.add(frontBumper);

    // Slightly tilted side mirrors on both front doors
    [-1.04, 1.04].forEach(function (mx, idx) {
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), steelBeamMat);
      arm.position.set(mx * 0.94, 1.48, -1.65);
      g.add(arm);

      var mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), steelBeamMat);
      mirror.position.set(mx, 1.42, -1.65);
      mirror.rotation.z = idx === 0 ? 0.18 : -0.24; // slightly tilted/knocked askew!
      mirror.rotation.y = idx === 0 ? -0.15 : 0.15;
      g.add(mirror);
    });

    // Front & Rear Lagos license plates
    var plateMat = Math.random() < 0.5 ? plateMatA : plateMatB;
    var rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat);
    rearPlate.position.set(0, 0.66, 2.26);
    g.add(rearPlate);

    var frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.2), plateMat);
    frontPlate.position.set(0, 0.66, -2.26);
    frontPlate.rotation.y = Math.PI;
    g.add(frontPlate);

    // Lights
    [-0.74, 0.74].forEach(function (lx) {
      var tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), taillightMat);
      tl.position.set(lx, 0.74, 2.24);
      g.add(tl);

      var hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.08), headlightMat);
      hl.position.set(lx, 0.74, -2.24);
      g.add(hl);
    });

    // Roof luggage rack
    var rackBase = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.12, 3.6), roofRackMat);
    rackBase.position.set(0, 2.08, 0);
    g.add(rackBase);
    [-0.82, 0.82].forEach(function (rx) {
      var rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 3.6), roofRackMat);
      rail.position.set(rx, 2.18, 0);
      g.add(rail);
    });

    // Wheels
    [-0.92, 0.92].forEach(function (wx) {
      [-1.35, 1.35].forEach(function (wz) {
        var wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.32, wz);
        g.add(wheel);
      });
    });

    // If oncoming, rotate 180 deg so headlights face the player!
    if (isOncoming) {
      g.rotation.y = Math.PI;
      // Add subtle headlight glow cones
      [-0.74, 0.74].forEach(function (lx) {
        var cone = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.6, 10, 1, true), headlightGlowMat);
        cone.rotation.x = Math.PI / 2;
        cone.position.set(lx, 0.65, -3.55);
        g.add(cone);
      });
    }

    // If parked/broken down, place reflective red hazard triangle behind it!
    if (isParked) {
      var triGroup = new THREE.Group();
      triGroup.position.set(0, 0, 3.15);
      var triRing = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 3), hazardRedMat);
      triRing.rotation.x = Math.PI / 2;
      triRing.position.y = 0.28;
      triGroup.add(triRing);
      var triInner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 3), whiteReflectiveMat);
      triInner.rotation.x = Math.PI / 2;
      triInner.position.y = 0.28;
      triGroup.add(triInner);
      g.add(triGroup);
    }

    return {
      mesh: g,
      box: { halfW: 0.93, minY: 0, maxY: 2.24, halfD: 2.22 },
      hazardKind: 'VEHICLE'
    };
  }

  // 2. KEKE NAPEP (Yellow tricycle with black canopy, weaving between lanes)
  function buildKekeNapep() {
    var g = new THREE.Group();

    // Lower yellow body shell
    var lower = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.76, 2.15), kekeYellowMat);
    lower.position.set(0, 0.6, 0.1);
    lower.castShadow = true;
    g.add(lower);

    // Front nose cowling
    var nose = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.75), kekeYellowMat);
    nose.position.set(0, 0.68, 1.25);
    g.add(nose);

    // Black canvas canopy roof + side curtains
    var roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 2.25), kekeCanopyMat);
    roof.position.set(0, 1.66, 0);
    roof.castShadow = true;
    g.add(roof);

    var backCurtain = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.72, 0.1), kekeCanopyMat);
    backCurtain.position.set(0, 1.28, -1.02);
    g.add(backCurtain);

    // Canopy support struts
    [-0.62, 0.62].forEach(function (sx) {
      [-0.95, 0.85].forEach(function (sz) {
        var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 6), steelBeamMat);
        strut.position.set(sx, 1.26, sz);
        g.add(strut);
      });
    });

    // Windshield & glowing headlight
    var windshield = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.06), darkGlassMat);
    windshield.position.set(0, 1.26, 1.15);
    windshield.rotation.x = -0.22;
    g.add(windshield);

    var hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), headlightMat);
    hl.position.set(0, 0.72, 1.62);
    g.add(hl);

    var hlGlow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.0, 10, 1, true), headlightGlowMat);
    hlGlow.rotation.x = -Math.PI / 2;
    hlGlow.position.set(0, 0.65, 2.6);
    g.add(hlGlow);

    // 1 front wheel + 2 rear wheels
    var fWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 10), tireMat);
    fWheel.rotation.z = Math.PI / 2;
    fWheel.position.set(0, 0.26, 1.25);
    g.add(fWheel);

    [-0.68, 0.68].forEach(function (wx) {
      var rWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.18, 10), tireMat);
      rWheel.rotation.z = Math.PI / 2;
      rWheel.position.set(wx, 0.27, -0.75);
      g.add(rWheel);
    });

    // Turn slightly so Keke drives toward player (oncoming weaver) or away
    return {
      mesh: g,
      box: { halfW: 0.7, minY: 0, maxY: 1.75, halfD: 1.35 },
      hazardKind: 'VEHICLE'
    };
  }

  // 3. OKADA (Commercial motorcycle + rider weaving aggressively with headlights on)
  function buildOkadaHazard() {
    var g = new THREE.Group();

    // Frame & tank
    var frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 1.55), okadaFrameMat);
    frame.position.set(0, 0.58, 0);
    frame.castShadow = true;
    g.add(frame);

    // Front & rear wheels
    [-0.65, 0.65].forEach(function (wz) {
      var wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.32, wz);
      g.add(wheel);
      var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.15, 10), wheelRimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(0, 0.32, wz);
      g.add(rim);
    });

    // Handlebars + glowing headlight facing player (+Z)
    var bar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.06), steelBeamMat);
    bar.position.set(0, 1.02, 0.54);
    g.add(bar);

    var hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), headlightMat);
    hl.position.set(0, 0.88, 0.72);
    g.add(hl);

    var hlCone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.1, 10, 1, true), headlightGlowMat);
    hlCone.rotation.x = -Math.PI / 2;
    hlCone.position.set(0, 0.8, 1.75);
    g.add(hlCone);

    // Rider torso (reflective safety vest) + helmet
    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.28), riderVestMat);
    torso.position.set(0, 1.12, -0.08);
    torso.rotation.x = 0.25;
    torso.castShadow = true;
    g.add(torso);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), helmetMat);
    head.position.set(0, 1.54, 0.02);
    g.add(head);

    return {
      mesh: g,
      box: { halfW: 0.44, minY: 0, maxY: 1.7, halfD: 0.85 },
      hazardKind: 'VEHICLE'
    };
  }

  // 4A. OVERHEAD SIGNBOARD GANTRY (Slide Under)
  function buildOverheadGantry() {
    var g = new THREE.Group();
    [-1.16, 1.16].forEach(function (sx) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.85, 0.18), steelBeamMat);
      post.position.set(sx, 1.425, 0);
      post.castShadow = true;
      g.add(post);
    });

    var signMat = new THREE.MeshStandardMaterial({ map: gantrySignTex, roughness: 0.45 });
    var board = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.96, 0.16), signMat);
    board.position.set(0, 1.58, 0); // bottom edge at 1.10m!
    board.castShadow = true;
    g.add(board);

    var topTruss = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.16, 0.22), steelBeamMat);
    topTruss.position.set(0, 2.75, 0);
    g.add(topTruss);

    return {
      mesh: g,
      box: { halfW: 1.04, minY: 1.08, maxY: 2.85, halfD: 0.22 },
      hazardKind: 'VEHICLE'
    };
  }

  // 4B. LOW-HANGING DANFO OPEN TAILGATE (Slide Under)
  function buildDanfoTailgate() {
    var g = new THREE.Group();
    [-1.14, 1.14].forEach(function (sx) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.22), steelBeamMat);
      post.position.set(sx, 1.3, 0);
      post.castShadow = true;
      g.add(post);
    });

    // Upper frame + open propped yellow-black tailgate hanging down to y = 1.10m
    var upperBox = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.72, 1.35), danfoMat);
    upperBox.position.set(0, 2.24, -0.35);
    upperBox.castShadow = true;
    g.add(upperBox);

    var tailgate = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.82, 0.12), danfoMat);
    tailgate.position.set(0, 1.52, 0.26); // bottom edge at 1.11m!
    tailgate.rotation.x = -0.18;
    tailgate.castShadow = true;
    g.add(tailgate);

    return {
      mesh: g,
      box: { halfW: 1.04, minY: 1.08, maxY: 2.65, halfD: 0.35 },
      hazardKind: 'VEHICLE'
    };
  }

  // 4C. LASTMA / POLICE CHECKPOINT STRIPED BOOM BARRIER (Slide Under)
  function buildCheckpointBoom() {
    var g = new THREE.Group();
    [-1.18, 1.18].forEach(function (sx) {
      var base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.42), lowBarrierMat);
      base.position.set(sx, 0.12, 0);
      g.add(base);

      var stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.16), hazardOrangeMat);
      stanchion.position.set(sx, 0.74, 0);
      stanchion.castShadow = true;
      g.add(stanchion);
    });

    // Striped boom pole spanning across lane at y = 1.24m (bottom at 1.12m)
    var pole = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.24, 0.14), boomMat);
    pole.position.set(0, 1.24, 0);
    pole.castShadow = true;
    g.add(pole);

    return {
      mesh: g,
      box: { halfW: 1.06, minY: 1.1, maxY: 1.48, halfD: 0.2 },
      hazardKind: 'TRIP'
    };
  }

  // 5A. STACKED TYRES (Jump Over)
  function buildStackedTyres() {
    var g = new THREE.Group();
    var xPositions = [-0.62, 0.0, 0.62];
    xPositions.forEach(function (tx, i) {
      var stackH = i === 1 ? 3 : 2;
      for (var k = 0; k < stackH; k++) {
        var tyre = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.11, 8, 14), tireMat);
        tyre.rotation.x = Math.PI / 2;
        tyre.position.set(tx, 0.12 + k * 0.21, (i % 2 === 0 ? 0.05 : -0.05));
        tyre.castShadow = true;
        g.add(tyre);
      }
    });

    return {
      mesh: g,
      box: { halfW: 0.96, minY: 0, maxY: 0.76, halfD: 0.38 },
      hazardKind: 'TRIP'
    };
  }

  // 5B. CONCRETE DRAINAGE SLAB (Jump Over)
  function buildDrainageSlab() {
    var g = new THREE.Group();
    var slab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.76, 0.72), concreteSlabMat);
    slab.position.set(0, 0.38, 0);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    // Steel drainage grate bars on front face + bent rebar
    for (var gx = -0.75; gx <= 0.75; gx += 0.3) {
      var bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.06), rebarMat);
      bar.position.set(gx, 0.38, 0.37);
      g.add(bar);
    }

    var warning = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.16, 0.75), lowBarrierMat);
    warning.position.set(0, 0.72, 0);
    g.add(warning);

    return {
      mesh: g,
      box: { halfW: 0.98, minY: 0, maxY: 0.82, halfD: 0.38 },
      hazardKind: 'TRIP'
    };
  }

  // 5C. DEEP LAGOS POTHOLE WITH WARNING CONES (Jump Over)
  function buildLagosPothole() {
    var g = new THREE.Group();
    var pit = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.05), potholeMat);
    pit.rotation.x = -Math.PI / 2;
    pit.position.y = 0.025;
    pit.receiveShadow = true;
    g.add(pit);

    // Warning cones at front corners
    [-0.92, 0.92].forEach(function (cx) {
      var coneBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.32), hazardOrangeMat);
      coneBase.position.set(cx, 0.03, 0.82);
      g.add(coneBase);

      var cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 8), hazardOrangeMat);
      cone.position.set(cx, 0.25, 0.82);
      cone.castShadow = true;
      g.add(cone);

      var band = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.105, 0.11, 8), whiteReflectiveMat);
      band.position.set(cx, 0.27, 0.82);
      g.add(band);
    });

    return {
      mesh: g,
      box: { halfW: 0.95, minY: 0, maxY: 0.44, halfD: 0.92 },
      hazardKind: 'TRIP'
    };
  }

  var active = [];
  var nextSpawnZ = -48;

  function createByType(type) {
    switch (type) {
      case 'DANFO_PARKED':
      case 'DANFO_MOVING_AWAY':
      case 'DANFO_ONCOMING':
        return buildDanfoBus(type);
      case 'KEKE_NAPEP':
        return buildKekeNapep();
      case 'OKADA_HAZARD':
        return buildOkadaHazard();
      case 'OVERHEAD_GANTRY':
        return buildOverheadGantry();
      case 'DANFO_TAILGATE':
        return buildDanfoTailgate();
      case 'CHECKPOINT_BOOM':
        return buildCheckpointBoom();
      case 'STACKED_TYRES':
        return buildStackedTyres();
      case 'DRAINAGE_SLAB':
        return buildDrainageSlab();
      case 'LAGOS_POTHOLE':
      default:
        return buildLagosPothole();
    }
  }

  var jumpTypes = ['STACKED_TYRES', 'DRAINAGE_SLAB', 'LAGOS_POTHOLE'];
  var slideTypes = ['OVERHEAD_GANTRY', 'DANFO_TAILGATE', 'CHECKPOINT_BOOM'];
  var staticBlockers = ['DANFO_PARKED', 'DANFO_MOVING_AWAY'];
  var movingWeavers = ['KEKE_NAPEP', 'OKADA_HAZARD', 'DANFO_ONCOMING'];

  function addObstacle(type, laneIndex, zPos) {
    var item = createByType(type);
    var baseX = LANES[laneIndex];
    item.mesh.position.set(baseX, 0, zPos);
    scene.add(item.mesh);

    var rollSpeed = 0;
    var weaveAmp = 0;
    var weaveFreq = 0;
    var weavePhase = Math.random() * Math.PI * 2;
    var targetLane = laneIndex;

    if (type === 'DANFO_MOVING_AWAY') {
      rollSpeed = 6.2; // moves away (-Z) slower than runner
    } else if (type === 'DANFO_ONCOMING') {
      rollSpeed = -7.5; // moves toward (+Z) player
    } else if (type === 'KEKE_NAPEP') {
      rollSpeed = -5.0;
      weaveAmp = 1.35; // gently weaves across 1 adjacent lane side
      weaveFreq = 1.65;
    } else if (type === 'OKADA_HAZARD') {
      rollSpeed = -8.5;
      weaveAmp = 1.75; // aggressive weaving!
      weaveFreq = 2.6;
    }

    var obs = {
      type: type,
      mesh: item.mesh,
      box: item.box,
      hazardKind: item.hazardKind,
      baseX: baseX,
      x: baseX,
      z: zPos,
      laneIndex: laneIndex,
      rollSpeed: rollSpeed,
      weaveAmp: weaveAmp,
      weaveFreq: weaveFreq,
      weavePhase: weavePhase,
      tripped: false,
      nearMissed: false
    };
    active.push(obs);
    return obs;
  }

  function spawnRow(zPos, speed, onRowSpawned) {
    var lanes = [0, 1, 2];
    for (var i = lanes.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = lanes[i];
      lanes[i] = lanes[j];
      lanes[j] = tmp;
    }

    var roll = Math.random();
    var rowItems = [];
    var safeLane = lanes[2];

    if (roll < 0.28) {
      var singleType = Math.random() < 0.55
        ? jumpTypes[Math.floor(Math.random() * jumpTypes.length)]
        : slideTypes[Math.floor(Math.random() * slideTypes.length)];
      rowItems.push(addObstacle(singleType, lanes[0], zPos));
      safeLane = lanes[1];
    } else if (roll < 0.62) {
      var t0 = Math.random() < 0.55
        ? staticBlockers[Math.floor(Math.random() * staticBlockers.length)]
        : jumpTypes[Math.floor(Math.random() * jumpTypes.length)];
      var t1 = Math.random() < 0.5
        ? slideTypes[Math.floor(Math.random() * slideTypes.length)]
        : jumpTypes[Math.floor(Math.random() * jumpTypes.length)];
      rowItems.push(addObstacle(t0, lanes[0], zPos));
      rowItems.push(addObstacle(t1, lanes[1], zPos));
      safeLane = lanes[2];
    } else if (roll < 0.84) {
      var weaverType = movingWeavers[Math.floor(Math.random() * movingWeavers.length)];
      var weaverLane = weaverType === 'DANFO_ONCOMING' ? lanes[0] : 1;
      var otherLanes = [0, 1, 2].filter(function (l) { return l !== weaverLane; });
      safeLane = otherLanes[1];
      rowItems.push(addObstacle(weaverType, weaverLane, zPos));
      if (weaverType === 'DANFO_ONCOMING') {
        rowItems.push(addObstacle(jumpTypes[Math.floor(Math.random() * jumpTypes.length)], otherLanes[0], zPos));
      }
    } else {
      var passType = Math.random() < 0.5
        ? jumpTypes[Math.floor(Math.random() * jumpTypes.length)]
        : slideTypes[Math.floor(Math.random() * slideTypes.length)];
      rowItems.push(addObstacle(passType, lanes[0], zPos));
      rowItems.push(addObstacle(staticBlockers[Math.floor(Math.random() * staticBlockers.length)], lanes[1], zPos));
      rowItems.push(addObstacle('DANFO_PARKED', lanes[2], zPos));
      safeLane = lanes[0];
    }

    if (onRowSpawned) {
      onRowSpawned(zPos, safeLane, rowItems);
    }
  }

  function update(dt, speed, playerZ, playerBox, isInvincible, onRowSpawned, onNearMiss) {
    while (nextSpawnZ > playerZ - 175) {
      spawnRow(nextSpawnZ, speed, onRowSpawned);
      var gap = Math.max(20, 30 - (speed - 16) * 0.28) + Math.random() * 8;
      nextSpawnZ -= gap;
    }

    var collisionResult = null;
    var playerCenterX = (playerBox.minX + playerBox.maxX) * 0.5;

    for (var i = active.length - 1; i >= 0; i--) {
      var obs = active[i];

      if (obs.rollSpeed !== 0) {
        obs.z -= obs.rollSpeed * dt;
      }

      if (obs.weaveAmp > 0) {
        obs.weavePhase += dt * obs.weaveFreq;
        var nextX = THREE.MathUtils.clamp(
          obs.baseX + Math.sin(obs.weavePhase) * obs.weaveAmp,
          -2.85,
          2.85
        );
        var tilt = (nextX - obs.x) / Math.max(0.001, dt);
        obs.x = nextX;
        obs.mesh.rotation.z = THREE.MathUtils.clamp(-tilt * 0.04, -0.25, 0.25);
      }

      obs.mesh.position.set(obs.x, 0, obs.z);

      var b = obs.box;
      var oMinX = obs.x - b.halfW;
      var oMaxX = obs.x + b.halfW;
      var oMinY = b.minY;
      var oMaxY = b.maxY;
      var oMinZ = obs.z - b.halfD;
      var oMaxZ = obs.z + b.halfD;

      var hitNow = false;
      if (!isInvincible && !obs.tripped) {
        if (
          playerBox.maxX > oMinX &&
          playerBox.minX < oMaxX &&
          playerBox.maxY > oMinY &&
          playerBox.minY < oMaxY &&
          playerBox.maxZ > oMinZ &&
          playerBox.minZ < oMaxZ
        ) {
          hitNow = true;
          obs.tripped = true;
          var isGlancing = Math.abs(playerCenterX - obs.x) >= (b.halfW * 0.62);
          if (obs.hazardKind === 'TRIP' || isGlancing) {
            collisionResult = { kind: 'TRIP', obs: obs };
          } else {
            collisionResult = { kind: 'FATAL', obs: obs };
          }
        }
      }

      // Near-miss trigger for vehicles (whizzing past a Danfo / Keke / Okada in adjacent lane or tight dodge!)
      if (!hitNow && !obs.nearMissed && obs.hazardKind === 'VEHICLE') {
        var isVehicle = obs.type.indexOf('DANFO') === 0 || obs.type === 'KEKE_NAPEP' || obs.type === 'OKADA_HAZARD';
        if (isVehicle) {
          var closeZ = Math.abs(playerZ - obs.z) < b.halfD + 0.85;
          var closeX = Math.abs(playerCenterX - obs.x) < b.halfW + 1.95;
          if (closeZ && closeX) {
            obs.nearMissed = true;
            if (onNearMiss) onNearMiss(obs);
          }
        }
      }

      if (obs.z > playerZ + 18) {
        scene.remove(obs.mesh);
        active.splice(i, 1);
      }
    }

    return collisionResult;
  }

  function getSafeLaneNear(zTarget) {
    var blocked = [false, false, false];
    for (var i = 0; i < active.length; i++) {
      var obs = active[i];
      if (Math.abs(obs.z - zTarget) < 9.5) {
        // Check which lanes are covered by obs.x
        for (var l = 0; l < 3; l++) {
          if (Math.abs(obs.x - LANES[l]) < obs.box.halfW + 0.65) {
            blocked[l] = true;
          }
        }
      }
    }
    for (var l2 = 0; l2 < 3; l2++) {
      if (!blocked[l2]) return l2;
    }
    return 1;
  }

  function reset() {
    for (var i = 0; i < active.length; i++) {
      scene.remove(active[i].mesh);
    }
    active.length = 0;
    nextSpawnZ = -48;
  }

  return {
    update: update,
    getSafeLaneNear: getSafeLaneNear,
    reset: reset
  };
};
