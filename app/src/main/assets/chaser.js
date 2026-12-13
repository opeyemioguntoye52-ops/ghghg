window.EkoChaser = function (scene) {
  var skinMat = new THREE.MeshStandardMaterial({ color: 0x4b2a1c, roughness: 0.65 });
  var lastmaVestMat = new THREE.MeshStandardMaterial({
    color: 0x84cc16,
    roughness: 0.5,
    emissive: new THREE.Color(0x365314),
    emissiveIntensity: 0.35
  });
  var lastmaNavyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  var lastmaCapMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });

  var agberoShirtMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72 });
  var agberoJeansMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  var agberoBandanaMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });

  function buildChaserRig(isLastma) {
    var g = new THREE.Group();
    var hips = new THREE.Group();
    hips.position.y = 0.96;
    g.add(hips);

    var torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.54, 0.28),
      isLastma ? lastmaVestMat : agberoShirtMat
    );
    torso.position.y = 0.32;
    torso.castShadow = true;
    hips.add(torso);

    var head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat);
    head.position.y = 0.74;
    head.castShadow = true;
    hips.add(head);

    var headgear = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.1, 0.27),
      isLastma ? lastmaCapMat : agberoBandanaMat
    );
    headgear.position.set(0, 0.86, -0.02);
    hips.add(headgear);

    // Arms & Legs
    function limb(x, y, w, h, mat) {
      var p = new THREE.Group();
      p.position.set(x, y, 0);
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
      m.position.y = -h * 0.5;
      m.castShadow = true;
      p.add(m);
      hips.add(p);
      return p;
    }

    var legMat = isLastma ? lastmaNavyMat : agberoJeansMat;
    var leftLeg = limb(-0.12, 0.02, 0.16, 0.88, legMat);
    var rightLeg = limb(0.12, 0.02, 0.16, 0.88, legMat);
    var leftArm = limb(-0.3, 0.54, 0.12, 0.52, skinMat);
    var rightArm = limb(0.3, 0.54, 0.12, 0.52, skinMat);

    return {
      mesh: g,
      hips: hips,
      leftLeg: leftLeg,
      rightLeg: rightLeg,
      leftArm: leftArm,
      rightArm: rightArm
    };
  }

  var lastmaRig = buildChaserRig(true);
  var agberoRig = buildChaserRig(false);
  lastmaRig.mesh.visible = false;
  agberoRig.mesh.visible = false;
  scene.add(lastmaRig.mesh);
  scene.add(agberoRig.mesh);

  var activeRig = lastmaRig;
  var chaserType = 'LASTMA';
  var chaseTimer = 0;
  var zOffset = 7.5;
  var chaserX = 0;
  var phase = 0;
  var lunging = false;

  function trigger() {
    chaserType = Math.random() < 0.55 ? 'LASTMA' : 'AGBERO';
    lastmaRig.mesh.visible = chaserType === 'LASTMA';
    agberoRig.mesh.visible = chaserType === 'AGBERO';
    activeRig = chaserType === 'LASTMA' ? lastmaRig : agberoRig;
    chaseTimer = 5.0;
    zOffset = 5.2;
    lunging = false;
    return chaserType;
  }

  function lunge() {
    lunging = true;
    if (chaseTimer <= 0) {
      trigger();
    }
    chaseTimer = 1.5;
    zOffset = 0.9;
  }

  function clear() {
    chaseTimer = 0;
    lunging = false;
    lastmaRig.mesh.visible = false;
    agberoRig.mesh.visible = false;
  }

  function update(dt, playerX, playerZ, speed) {
    if (chaseTimer <= 0 && zOffset > 7.0) {
      lastmaRig.mesh.visible = false;
      agberoRig.mesh.visible = false;
      return;
    }

    if (chaseTimer > 0 && !lunging) {
      chaseTimer = Math.max(0, chaseTimer - dt);
    }

    var targetZOffset = lunging ? 0.85 : (chaseTimer > 0 ? 2.05 : 7.5);
    zOffset = THREE.MathUtils.lerp(zOffset, targetZOffset, Math.min(1, dt * 6.5));
    chaserX = THREE.MathUtils.lerp(chaserX, playerX, Math.min(1, dt * 8.5));

    activeRig.mesh.position.set(chaserX, 0, playerZ + zOffset);

    phase += dt * (11 + speed * 0.25);
    var s = Math.sin(phase);
    activeRig.hips.position.y = 0.94 + Math.abs(Math.cos(phase)) * 0.08;
    activeRig.hips.rotation.x = 0.24;
    activeRig.leftLeg.rotation.x = s * 0.95;
    activeRig.rightLeg.rotation.x = -s * 0.95;
    // Frantic waving/chasing arms
    activeRig.leftArm.rotation.x = -s * 0.9 - 0.55;
    activeRig.rightArm.rotation.x = s * 0.9 - 0.55;
  }

  function isActive() {
    return chaseTimer > 0;
  }

  function getTimeLeft() {
    return chaseTimer;
  }

  function getLabel() {
    return chaserType === 'LASTMA' ? 'LASTMA OFFICER' : 'AGBERO';
  }

  function reset() {
    clear();
    zOffset = 7.5;
    chaserX = 0;
    phase = 0;
  }

  return {
    trigger: trigger,
    lunge: lunge,
    clear: clear,
    update: update,
    isActive: isActive,
    getTimeLeft: getTimeLeft,
    getLabel: getLabel,
    reset: reset
  };
};
