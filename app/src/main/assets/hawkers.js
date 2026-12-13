window.EkoHawkers = function (scene) {
  var skinMat = new THREE.MeshStandardMaterial({ color: 0x4b2a1c, roughness: 0.68 });
  var shirtColors = [0xd97706, 0x0ea5e9, 0x10b981, 0xec4899, 0xeab308];
  var trouserMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });
  var trayMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.4 });
  var galaMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  var lacaseraMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.25, metalness: 0.1 });
  var chipsMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  var waterMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82, roughness: 0.2 });

  function createHawker(variant) {
    var g = new THREE.Group();
    var shirtMat = new THREE.MeshStandardMaterial({
      color: shirtColors[variant % shirtColors.length],
      roughness: 0.72
    });

    // Legs
    var leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.15), trouserMat);
    leftLeg.position.set(-0.1, 0.36, 0);
    leftLeg.castShadow = true;
    g.add(leftLeg);

    var rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.15), trouserMat);
    rightLeg.position.set(0.1, 0.36, 0);
    rightLeg.castShadow = true;
    g.add(rightLeg);

    // Torso
    var torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.54, 0.24), shirtMat);
    torso.position.set(0, 1.0, 0);
    torso.castShadow = true;
    g.add(torso);

    // Arms (one raised steadying the head tray, one swinging)
    var steadyArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.1), skinMat);
    steadyArm.position.set(0.26, 1.38, 0);
    steadyArm.rotation.z = -0.32;
    g.add(steadyArm);

    var swingArm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.1), skinMat);
    swingArm.position.set(-0.26, 0.96, 0);
    g.add(swingArm);

    // Head + cloth pad
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), skinMat);
    head.position.set(0, 1.42, 0);
    head.castShadow = true;
    g.add(head);

    var headPad = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), chipsMat);
    headPad.rotation.x = Math.PI / 2;
    headPad.position.set(0, 1.56, 0);
    g.add(headPad);

    // Head-carried goods tray (Gala, La Casera, Plantain Chips, Cold Pure Water sachets)
    var tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.06, 12), trayMat);
    tray.position.set(0, 1.62, 0);
    tray.castShadow = true;
    g.add(tray);

    // Gala packs
    for (var i = 0; i < 3; i++) {
      var gala = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.22), galaMat);
      gala.position.set(-0.14 + i * 0.12, 1.68, -0.1);
      g.add(gala);
    }

    // La Casera bottles
    [-0.16, 0.14].forEach(function (bx) {
      var bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.24, 8), lacaseraMat);
      bottle.position.set(bx, 1.76, 0.12);
      g.add(bottle);
    });

    // Plantain chips packs
    var chips = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.12), chipsMat);
    chips.position.set(0.0, 1.72, 0.16);
    g.add(chips);

    // Cold Pure Water sachets
    [-0.08, 0.1].forEach(function (wx) {
      var sachet = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.18), waterMat);
      sachet.position.set(wx, 1.68, 0.02);
      g.add(sachet);
    });

    return {
      mesh: g,
      leftLeg: leftLeg,
      rightLeg: rightLeg,
      swingArm: swingArm
    };
  }

  var active = [];
  var nextSpawnZ = -34;
  var variantIdx = 0;

  function spawnHawker(zPos) {
    var side = Math.random() < 0.5 ? -1 : 1;
    // Walk right along the outer lane edge / median barrier shoulder so players in outer lanes get close calls!
    var laneEdgeX = side * (3.78 + Math.random() * 0.32);
    var h = createHawker(variantIdx++);
    h.mesh.position.set(laneEdgeX, 0, zPos);
    // Walk toward or along the expressway
    var walkDir = Math.random() < 0.5 ? 1 : -1;
    h.mesh.rotation.y = walkDir > 0 ? 0 : Math.PI;
    scene.add(h.mesh);

    active.push({
      mesh: h.mesh,
      leftLeg: h.leftLeg,
      rightLeg: h.rightLeg,
      swingArm: h.swingArm,
      x: laneEdgeX,
      z: zPos,
      walkSpeed: walkDir * (1.2 + Math.random() * 0.6),
      phase: Math.random() * Math.PI * 2,
      closeCallTriggered: false
    });
  }

  function update(dt, playerX, playerY, playerZ, onCloseCall) {
    while (nextSpawnZ > playerZ - 165) {
      spawnHawker(nextSpawnZ);
      nextSpawnZ -= (26 + Math.random() * 20);
    }

    for (var i = active.length - 1; i >= 0; i--) {
      var hw = active[i];
      hw.z += hw.walkSpeed * dt;
      hw.phase += dt * 5.2;
      hw.mesh.position.z = hw.z;

      // Walking animation
      var s = Math.sin(hw.phase);
      hw.leftLeg.rotation.x = s * 0.45;
      hw.rightLeg.rotation.x = -s * 0.45;
      hw.swingArm.rotation.x = s * 0.35;

      // Trigger Close Call! +50 when runner speeds closely past the vendor!
      if (!hw.closeCallTriggered) {
        var dx = Math.abs(playerX - hw.x);
        var dz = Math.abs(playerZ - hw.z);
        if (dx < 1.55 && dz < 1.15 && playerY < 1.9) {
          hw.closeCallTriggered = true;
          if (onCloseCall) onCloseCall(hw.x, hw.z);
        }
      }

      if (hw.z > playerZ + 16) {
        scene.remove(hw.mesh);
        active.splice(i, 1);
      }
    }
  }

  function reset() {
    for (var i = 0; i < active.length; i++) {
      scene.remove(active[i].mesh);
    }
    active.length = 0;
    nextSpawnZ = -34;
  }

  return {
    update: update,
    reset: reset
  };
};
