window.EkoWorld = function (scene) {
  var SEGMENT_LEN = 40;
  var SEGMENT_COUNT = 8;
  var ROAD_WIDTH = 9.4;

  var asphaltTex = EkoTextures.createAsphaltTextures();
  var barrierTex = EkoTextures.createConcreteBarrierTextures();
  var deckTex = EkoTextures.createBridgeDeckTexture();

  var roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex.map,
    bumpMap: asphaltTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap: asphaltTex.roughnessMap,
    roughness: 0.85,
    metalness: 0.08
  });

  var barrierMat = new THREE.MeshStandardMaterial({
    map: barrierTex.map,
    bumpMap: barrierTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.82,
    metalness: 0.06
  });

  var concreteCapMat = new THREE.MeshStandardMaterial({
    color: 0x5c5850,
    roughness: 0.9,
    metalness: 0.04
  });

  var steelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4452,
    roughness: 0.55,
    metalness: 0.68
  });

  var bridgeDeckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.85,
    metalness: 0.25
  });

  var lampPostMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.45,
    metalness: 0.75
  });

  var lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });

  var lagoonMat = new THREE.MeshStandardMaterial({
    color: 0x2b4555,
    roughness: 0.25,
    metalness: 0.55
  });

  var groundMat = new THREE.MeshStandardMaterial({
    color: 0x5d4430,
    roughness: 0.96,
    metalness: 0.02
  });

  var buildingMats = [
    new THREE.MeshStandardMaterial({ map: EkoTextures.createBuildingFacadeTexture('#8c6b52', '#fcd34d'), roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ map: EkoTextures.createBuildingFacadeTexture('#687482', '#fde68a'), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: EkoTextures.createBuildingFacadeTexture('#9b5e47', '#fbbf24'), roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ map: EkoTextures.createBuildingFacadeTexture('#4d5966', '#fef08a'), roughness: 0.82 })
  ];

  var billboardMats = [0, 1, 2, 3].map(function (i) {
    return new THREE.MeshStandardMaterial({
      map: EkoTextures.createBillboardTexture(i),
      roughness: 0.55,
      emissive: new THREE.Color(0x221a10),
      emissiveIntensity: 0.35
    });
  });

  var gantrySigns = [
    EkoTextures.createGantrySignTexture('THIRD MAINLAND BRIDGE', 'VICTORIA ISLAND  ↑   •   IKOYI  ➔', '#0b5d3b'),
    EkoTextures.createGantrySignTexture('OSHODI - APAPA EXP.', 'IKEJA  ➔   •   ISOLO / MILE 2  ↑', '#0e4a7b'),
    EkoTextures.createGantrySignTexture('LAGOS MAINLAND', 'IYANA OWORO  ↑   •   ANTHONY  ➔', '#0b5d3b')
  ];

  // Sky Dome Shader (West African golden-hour horizon + sun disc)
  var skyGeo = new THREE.SphereGeometry(280, 32, 20);
  var skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      sunDir: { value: new THREE.Vector3(-0.32, 0.19, -0.92).normalize() }
    },
    vertexShader: [
      'varying vec3 vWorldPos;',
      'void main() {',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vWorldPos = wp.xyz;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying vec3 vWorldPos;',
      'uniform vec3 sunDir;',
      'void main() {',
      '  vec3 dir = normalize(vWorldPos);',
      '  float h = clamp(dir.y, -0.1, 1.0);',
      '  vec3 zenith = vec3(0.16, 0.28, 0.46);',
      '  vec3 mid = vec3(0.75, 0.42, 0.26);',
      '  vec3 horizon = vec3(0.95, 0.64, 0.28);',
      '  vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));',
      '  col = mix(col, zenith, smoothstep(0.20, 0.72, h));',
      '  float sunAmt = max(dot(dir, sunDir), 0.0);',
      '  col += vec3(1.0, 0.72, 0.32) * pow(sunAmt, 10.0) * 0.55;',
      '  col += vec3(1.0, 0.93, 0.75) * smoothstep(0.996, 0.9992, sunAmt) * 1.4;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  var skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // Distant Lagos Island skyline silhouette on horizon
  var skylineGroup = new THREE.Group();
  var skylineMat = new THREE.MeshBasicMaterial({ color: 0x6e4f42, fog: true });
  var towerSpecs = [
    [-48, 22, 8], [-38, 34, 9], [-27, 26, 7], [-18, 42, 10],
    [-8, 29, 8], [16, 24, 9], [28, 38, 10], [40, 28, 8], [52, 20, 9]
  ];
  towerSpecs.forEach(function (t) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(t[2], t[1], 8), skylineMat);
    m.position.set(t[0], t[1] * 0.5 - 1, -185);
    skylineGroup.add(m);
  });
  scene.add(skylineGroup);

  // Shared geometries
  var roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LEN);
  var barrierBaseGeo = new THREE.BoxGeometry(0.62, 0.92, SEGMENT_LEN);
  var barrierTopGeo = new THREE.BoxGeometry(0.36, 0.2, SEGMENT_LEN);
  var lagoonPlaneGeo = new THREE.PlaneGeometry(90, SEGMENT_LEN);
  var rightGroundGeo = new THREE.PlaneGeometry(90, SEGMENT_LEN);

  function createPedestrianBridge(signTex) {
    var g = new THREE.Group();
    var span = 12.6;
    var deckY = 4.65;

    // Concrete piers outside barriers
    [-6.1, 6.1].forEach(function (px) {
      var pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.6, 1.3), concreteCapMat);
      pier.position.set(px, 3.3, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      g.add(pier);

      // Staircase ramp suggestion on right side
      if (px > 0) {
        var stair = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 7.5), steelMat);
        stair.position.set(px + 1.2, 2.35, 3.2);
        stair.rotation.x = 0.56;
        g.add(stair);
      }
    });

    // Bridge walkway deck
    var deck = new THREE.Mesh(new THREE.BoxGeometry(span, 0.38, 2.5), bridgeDeckMat);
    deck.position.set(0, deckY, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    // Steel truss side rails & overhead roof cage (Oshodi/Ikeja style)
    [-1.15, 1.15].forEach(function (rz) {
      var topRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.16, 0.14), steelMat);
      topRail.position.set(0, deckY + 1.85, rz);
      g.add(topRail);

      var midRail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.1, 0.1), steelMat);
      midRail.position.set(0, deckY + 0.95, rz);
      g.add(midRail);

      for (var sx = -5.4; sx <= 5.4; sx += 1.35) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.85, 0.11), steelMat);
        post.position.set(sx, deckY + 0.95, rz);
        g.add(post);

        if (sx < 5.0) {
          var diag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.08), steelMat);
          diag.position.set(sx + 0.67, deckY + 0.95, rz);
          diag.rotation.z = 0.58;
          g.add(diag);
        }
      }
    });

    // Cross roof trusses
    for (var cx = -5.4; cx <= 5.4; cx += 2.7) {
      var crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.4), steelMat);
      crossBeam.position.set(cx, deckY + 1.85, 0);
      g.add(crossBeam);
    }

    // Highway directional gantry sign mounted on front face
    var signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.45,
      emissive: new THREE.Color(0x0a2e1a),
      emissiveIntensity: 0.3
    });
    var signMesh = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.75, 0.12), signMat);
    signMesh.position.set(0, deckY + 0.9, 1.28);
    g.add(signMesh);

    return g;
  }

  function createStreetLamp(sideX) {
    var g = new THREE.Group();
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 8), lampPostMat);
    pole.position.set(sideX, 3.8, 0);
    pole.castShadow = true;
    g.add(pole);

    var armDir = sideX < 0 ? 1 : -1;
    var arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.1), lampPostMat);
    arm.position.set(sideX + armDir * 0.9, 7.4, 0);
    arm.rotation.z = armDir * 0.14;
    g.add(arm);

    var fixture = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.28), lampPostMat);
    fixture.position.set(sideX + armDir * 1.75, 7.5, 0);
    g.add(fixture);

    var bulb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.2), lampBulbMat);
    bulb.position.set(sideX + armDir * 1.75, 7.42, 0);
    g.add(bulb);

    return g;
  }

  function createPalmTree() {
    var g = new THREE.Group();
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.92 });
    var leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.8, side: THREE.DoubleSide });
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.26, 6.5, 7), trunkMat);
    trunk.position.y = 3.25;
    trunk.rotation.z = 0.06;
    g.add(trunk);

    for (var i = 0; i < 6; i++) {
      var frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 4), leafMat);
      frond.position.set(0, 6.4, 0);
      frond.rotation.order = 'YXZ';
      frond.rotation.y = (i / 6) * Math.PI * 2;
      frond.rotation.x = 1.15;
      g.add(frond);
    }
    return g;
  }

  function createSegment(index) {
    var seg = new THREE.Group();

    // Road asphalt deck
    var road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    seg.add(road);

    // Left & Right concrete median barriers (yellow & black striped)
    [-ROAD_WIDTH * 0.5 - 0.31, ROAD_WIDTH * 0.5 + 0.31].forEach(function (bx) {
      var bBase = new THREE.Mesh(barrierBaseGeo, barrierMat);
      bBase.position.set(bx, 0.46, 0);
      bBase.castShadow = true;
      bBase.receiveShadow = true;
      seg.add(bBase);

      var bTop = new THREE.Mesh(barrierTopGeo, concreteCapMat);
      bTop.position.set(bx, 1.01, 0);
      bTop.castShadow = true;
      seg.add(bTop);
    });

    // Left side: Third Mainland Lagoon shimmer + bridge edge parapet
    var lagoon = new THREE.Mesh(lagoonPlaneGeo, lagoonMat);
    lagoon.rotation.x = -Math.PI / 2;
    lagoon.position.set(-ROAD_WIDTH * 0.5 - 45.7, -1.6, 0);
    seg.add(lagoon);

    // Right side: Dusty Lagos roadside earth shoulder
    var shoulder = new THREE.Mesh(rightGroundGeo, groundMat);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(ROAD_WIDTH * 0.5 + 45.7, -0.08, 0);
    shoulder.receiveShadow = true;
    seg.add(shoulder);

    // Streetlamps every 20m alternating/twin
    seg.add(createStreetLamp(-5.3));
    var rightLamp = createStreetLamp(5.3);
    rightLamp.position.z = -SEGMENT_LEN * 0.5;
    seg.add(rightLamp);

    // Lagos skyline/commercial buildings along right roadside
    for (var bz = -14; bz <= 14; bz += 14) {
      var bh = 9 + ((index * 7 + bz + 20) % 13);
      var bw = 8 + ((index + Math.abs(bz)) % 5);
      var bd = 9 + ((index * 3) % 4);
      var bMat = buildingMats[Math.abs(index + bz) % buildingMats.length];
      var bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
      bldg.position.set(14.5 + bw * 0.5 + ((index % 3) * 1.4), bh * 0.5 - 0.1, bz);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      seg.add(bldg);
    }

    // Occasional palm tree on right shoulder
    if (index % 2 === 0) {
      var palm = createPalmTree();
      palm.position.set(8.6, 0, -8);
      seg.add(palm);
    }

    // Billboard on alternating segments
    if (index % 2 === 1) {
      var bbGroup = new THREE.Group();
      var bbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 5.5, 8), steelMat);
      bbPost.position.set(9.4, 2.75, 4);
      bbGroup.add(bbPost);
      var bbBoard = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 2.8, 0.26),
        billboardMats[index % billboardMats.length]
      );
      bbBoard.position.set(8.6, 5.9, 4);
      bbBoard.rotation.y = -0.35;
      bbGroup.add(bbBoard);
      seg.add(bbGroup);
    }

    // Overhead Oshodi / Ikeja steel pedestrian bridge every 3 segments
    if (index % 3 === 1) {
      var bridge = createPedestrianBridge(gantrySigns[index % gantrySigns.length]);
      bridge.position.z = 0;
      seg.add(bridge);
    }

    seg.position.z = -index * SEGMENT_LEN;
    scene.add(seg);
    return seg;
  }

  var segments = [];
  for (var i = 0; i < SEGMENT_COUNT; i++) {
    segments.push(createSegment(i));
  }

  function update(dt, speed, playerZ) {
    skyMesh.position.z = playerZ;
    skylineGroup.position.z = playerZ;

    // Recycle segments behind camera to the front
    var recycleLimit = playerZ + SEGMENT_LEN * 1.1;
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      if (seg.position.z > recycleLimit) {
        seg.position.z -= SEGMENT_COUNT * SEGMENT_LEN;
      }
    }
  }

  function reset() {
    for (var i = 0; i < segments.length; i++) {
      segments[i].position.z = -i * SEGMENT_LEN;
    }
    skyMesh.position.z = 0;
    skylineGroup.position.z = 0;
  }

  return {
    update: update,
    reset: reset
  };
};
