window.EkoRunner = function (scene) {
  var root = new THREE.Group();
  scene.add(root);

  var rig = new THREE.Group();
  root.add(rig);

  // Materials: Nigerian youth with track tee, dark joggers, amber/white sneakers, and backpack
  var skinMat = new THREE.MeshStandardMaterial({ color: 0x4b2a1c, roughness: 0.65, metalness: 0.04 });
  var hairMat = new THREE.MeshStandardMaterial({ color: 0x121012, roughness: 0.92 });
  var shirtMat = new THREE.MeshStandardMaterial({ color: 0x0d8a5e, roughness: 0.72 });
  var shirtAccentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  var joggerMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.85 });
  var cuffMat = new THREE.MeshStandardMaterial({ color: 0x2a313d, roughness: 0.8 });
  var sneakerUpperMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42 });
  var sneakerSoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  var backpackMat = new THREE.MeshStandardMaterial({ color: 0x242934, roughness: 0.78 });
  var backpackTrimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, emissive: 0x553200, emissiveIntensity: 0.3 });

  // Pelvis / Hips pivot
  var hips = new THREE.Group();
  hips.position.y = 0.96;
  rig.add(hips);

  var pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.24), joggerMat);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  var torso = new THREE.Group();
  torso.position.y = 0.1;
  hips.add(torso);

  var chest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.27), shirtMat);
  chest.position.y = 0.26;
  chest.castShadow = true;
  torso.add(chest);

  var chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.28), shirtAccentMat);
  chestStripe.position.y = 0.34;
  torso.add(chestStripe);

  // Backpack
  var backpack = new THREE.Group();
  backpack.position.set(0, 0.27, 0.18);
  torso.add(backpack);

  var packMain = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.18), backpackMat);
  packMain.castShadow = true;
  backpack.add(packMain);

  var packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.08), backpackMat);
  packPocket.position.set(0, -0.09, 0.1);
  backpack.add(packPocket);

  var packReflector = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.02), backpackTrimMat);
  packReflector.position.set(0, 0.08, 0.1);
  backpack.add(packReflector);

  var packHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.05), backpackTrimMat);
  packHandle.position.set(0, 0.25, 0);
  backpack.add(packHandle);

  [-0.14, 0.14].forEach(function (sx) {
    var strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.44, 0.3), backpackMat);
    strap.position.set(sx, 0.27, 0.01);
    torso.add(strap);
  });

  // Neck + Head
  var headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torso.add(headGroup);

  var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 8), skinMat);
  neck.position.y = 0.04;
  headGroup.add(neck);

  var head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat);
  head.position.y = 0.2;
  head.castShadow = true;
  headGroup.add(head);

  var hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 0.25), hairMat);
  hairTop.position.set(0, 0.31, 0.01);
  headGroup.add(hairTop);

  var hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.16, 0.07), hairMat);
  hairBack.position.set(0, 0.22, 0.1);
  headGroup.add(hairBack);

  function createArm(sideSign) {
    var shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.28, 0.46, 0);
    torso.add(shoulder);

    var sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.14), shirtMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    var upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), skinMat);
    upperArm.position.y = -0.2;
    shoulder.add(upperArm);

    var elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    var forearm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), skinMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    var wristband = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.11), shirtAccentMat);
    wristband.position.y = -0.2;
    elbow.add(wristband);

    return { shoulder: shoulder, elbow: elbow };
  }

  var leftArm = createArm(-1);
  var rightArm = createArm(1);

  function createLeg(sideSign) {
    var hipJoint = new THREE.Group();
    hipJoint.position.set(sideSign * 0.12, -0.04, 0);
    hips.add(hipJoint);

    var thigh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.42, 0.18), joggerMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hipJoint.add(thigh);

    var knee = new THREE.Group();
    knee.position.y = -0.42;
    hipJoint.add(knee);

    var shin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.15), joggerMat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    knee.add(shin);

    var cuff = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.14), cuffMat);
    cuff.position.y = -0.37;
    knee.add(cuff);

    var ankle = new THREE.Group();
    ankle.position.y = -0.41;
    knee.add(ankle);

    var shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.26), sneakerUpperMat);
    shoeUpper.position.set(0, -0.03, -0.04);
    shoeUpper.castShadow = true;
    ankle.add(shoeUpper);

    var shoeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.14), sneakerSoleMat);
    shoeStripe.position.set(0, -0.025, -0.03);
    ankle.add(shoeStripe);

    var shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.055, 0.28), sneakerSoleMat);
    shoeSole.position.set(0, -0.095, -0.04);
    shoeSole.castShadow = true;
    ankle.add(shoeSole);

    return { hip: hipJoint, knee: knee, ankle: ankle };
  }

  var leftLeg = createLeg(-1);
  var rightLeg = createLeg(1);

  // Okada Express Ride motorcycle (attached under runner when power-up active!)
  var okadaBike = new THREE.Group();
  okadaBike.visible = false;
  rig.add(okadaBike);

  var bikeBodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.4 });
  var bikeTireMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.9 });
  var bikeMetalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.7 });
  var bikeHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  var bikeFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 1.55), bikeBodyMat);
  bikeFrame.position.set(0, 0.56, 0);
  bikeFrame.castShadow = true;
  okadaBike.add(bikeFrame);

  [-0.64, 0.64].forEach(function (wz) {
    var bw = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12), bikeTireMat);
    bw.rotation.z = Math.PI / 2;
    bw.position.set(0, 0.3, wz);
    okadaBike.add(bw);
  });

  var handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.06), bikeMetalMat);
  handleBar.position.set(0, 0.96, -0.5);
  okadaBike.add(handleBar);

  var bikeLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), bikeHeadlightMat);
  bikeLight.position.set(0, 0.85, -0.74);
  okadaBike.add(bikeLight);

  // Pure Water Invincibility Aura
  var auraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide
  });
  var waterAura = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 8, 22), auraMat);
  waterAura.rotation.x = Math.PI / 2;
  waterAura.position.y = 0.08;
  waterAura.visible = false;
  rig.add(waterAura);

  // Ground shadow blob
  var blobMat = new THREE.MeshBasicMaterial({
    color: 0x050608,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  var groundBlob = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), blobMat);
  groundBlob.rotation.x = -Math.PI / 2;
  groundBlob.position.y = 0.02;
  scene.add(groundBlob);

  var stridePhase = 0;
  var prevStepSin = 0;

  function updateAnimation(dt, state) {
    root.position.set(state.x, state.y, state.z);

    groundBlob.position.set(state.x, 0.02, state.z);
    var airFactor = Math.max(0.25, 1 - state.y * 0.26);
    groundBlob.scale.set(airFactor, airFactor, 1);
    blobMat.opacity = 0.42 * airFactor;

    waterAura.visible = !!state.isWaterBoost;
    if (waterAura.visible) {
      waterAura.rotation.z += dt * 4.0;
    }

    okadaBike.visible = !!state.isOnOkada;

    var dx = state.targetLaneX - state.x;
    rig.rotation.z = THREE.MathUtils.lerp(
      rig.rotation.z,
      -dx * (state.isOnOkada ? 0.16 : 0.11),
      Math.min(1, dt * 14)
    );

    if (state.isCrashed) {
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 0.52, Math.min(1, dt * 10));
      rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, -0.95, Math.min(1, dt * 10));
      torso.rotation.x = -0.35;
      leftArm.shoulder.rotation.x = -1.2;
      rightArm.shoulder.rotation.x = -0.8;
      return;
    }

    if (state.isStumbling) {
      rig.rotation.x = Math.sin(performance.now() * 0.03) * 0.24;
    } else {
      rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, 0, Math.min(1, dt * 12));
    }

    // Okada Express Riding Pose
    if (state.isOnOkada) {
      hips.position.y = 0.88 + Math.sin(performance.now() * 0.04) * 0.018;
      torso.rotation.x = 0.34;
      headGroup.rotation.x = -0.24;

      leftLeg.hip.rotation.x = 0.72;
      leftLeg.knee.rotation.x = 1.05;
      rightLeg.hip.rotation.x = 0.72;
      rightLeg.knee.rotation.x = 1.05;

      leftArm.shoulder.rotation.x = 0.82;
      leftArm.elbow.rotation.x = -0.4;
      rightArm.shoulder.rotation.x = 0.82;
      rightArm.elbow.rotation.x = -0.4;
      return;
    }

    if (state.isIdle) {
      stridePhase += dt * 4.2;
      hips.position.y = 0.95 + Math.sin(stridePhase) * 0.025;
      torso.rotation.x = 0.14;
      headGroup.rotation.x = -0.1;
      leftLeg.hip.rotation.x = 0.15;
      leftLeg.knee.rotation.x = 0.25;
      rightLeg.hip.rotation.x = -0.18;
      rightLeg.knee.rotation.x = 0.35;
      leftArm.shoulder.rotation.x = -0.25;
      leftArm.elbow.rotation.x = -0.9;
      rightArm.shoulder.rotation.x = 0.25;
      rightArm.elbow.rotation.x = -0.9;
      return;
    }

    if (state.isSliding) {
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 0.32, Math.min(1, dt * 18));
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, -1.05, Math.min(1, dt * 18));
      headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, 0.72, Math.min(1, dt * 18));

      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 1.32, Math.min(1, dt * 18));
      rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.12, Math.min(1, dt * 18));
      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, 0.85, Math.min(1, dt * 18));
      leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 1.35, Math.min(1, dt * 18));

      leftArm.shoulder.rotation.x = -0.8;
      leftArm.elbow.rotation.x = -0.6;
      rightArm.shoulder.rotation.x = 0.65;
      rightArm.elbow.rotation.x = -0.5;
      return;
    }

    if (state.isJumping) {
      hips.position.y = THREE.MathUtils.lerp(hips.position.y, 0.98, Math.min(1, dt * 14));
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.12, Math.min(1, dt * 12));
      headGroup.rotation.x = -0.05;

      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, 0.72, Math.min(1, dt * 12));
      leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 1.05, Math.min(1, dt * 12));
      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, -0.42, Math.min(1, dt * 12));
      rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.85, Math.min(1, dt * 12));

      leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -1.05, Math.min(1, dt * 12));
      leftArm.elbow.rotation.x = -0.85;
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, 0.68, Math.min(1, dt * 12));
      rightArm.elbow.rotation.x = -0.75;
      return;
    }

    var cadence = 8.5 + state.speed * 0.28;
    stridePhase += dt * cadence;

    var s = Math.sin(stridePhase);
    var c = Math.cos(stridePhase);

    if (state.isRunning && ((prevStepSin < 0 && s >= 0) || (prevStepSin > 0 && s <= 0))) {
      EkoAudio.playFootstep();
    }
    prevStepSin = s;

    hips.position.y = 0.94 + Math.abs(c) * 0.085;
    torso.rotation.x = 0.21 + Math.abs(s) * 0.04;
    headGroup.rotation.x = -0.16;
    backpack.position.y = 0.27 + Math.abs(s) * 0.025;

    leftLeg.hip.rotation.x = s * 0.95;
    leftLeg.knee.rotation.x = Math.max(0.08, -c * 1.1 + 0.52);
    leftLeg.ankle.rotation.x = s * 0.22;

    rightLeg.hip.rotation.x = -s * 0.95;
    rightLeg.knee.rotation.x = Math.max(0.08, c * 1.1 + 0.52);
    rightLeg.ankle.rotation.x = -s * 0.22;

    leftArm.shoulder.rotation.x = -s * 0.88;
    leftArm.elbow.rotation.x = -1.15 - Math.max(0, -s) * 0.35;

    rightArm.shoulder.rotation.x = s * 0.88;
    rightArm.elbow.rotation.x = -1.15 - Math.max(0, s) * 0.35;
  }

  function getHitbox(state) {
    var halfW = 0.28;
    var halfD = 0.25;
    var height = state.isSliding ? 0.68 : 1.7;
    return {
      minX: state.x - halfW,
      maxX: state.x + halfW,
      minY: state.y + 0.05,
      maxY: state.y + height,
      minZ: state.z - halfD,
      maxZ: state.z + halfD
    };
  }

  function reset() {
    stridePhase = 0;
    rig.rotation.set(0, 0, 0);
    hips.position.y = 0.96;
    okadaBike.visible = false;
    waterAura.visible = false;
  }

  return {
    updateAnimation: updateAnimation,
    getHitbox: getHitbox,
    reset: reset
  };
};
