window.EkoTextures = (function () {
  function rand(seed) {
    var x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  }

  function createAsphaltTextures() {
    var w = 512;
    var h = 1024;
    var colorCanvas = document.createElement('canvas');
    colorCanvas.width = w;
    colorCanvas.height = h;
    var ctx = colorCanvas.getContext('2d');

    var bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    var bCtx = bumpCanvas.getContext('2d');

    var roughCanvas = document.createElement('canvas');
    roughCanvas.width = w;
    roughCanvas.height = h;
    var rCtx = roughCanvas.getContext('2d');

    ctx.fillStyle = '#23262c';
    ctx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    rCtx.fillStyle = '#d8d8d8';
    rCtx.fillRect(0, 0, w, h);

    var leftGrad = ctx.createLinearGradient(0, 0, 56, 0);
    leftGrad.addColorStop(0, 'rgba(138, 108, 76, 0.55)');
    leftGrad.addColorStop(1, 'rgba(138, 108, 76, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 56, h);

    var rightGrad = ctx.createLinearGradient(w - 56, 0, w, 0);
    rightGrad.addColorStop(0, 'rgba(138, 108, 76, 0)');
    rightGrad.addColorStop(1, 'rgba(138, 108, 76, 0.55)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(w - 56, 0, 56, h);

    var laneCenters = [112, 256, 400];
    for (var i = 0; i < laneCenters.length; i++) {
      var lx = laneCenters[i];
      [-26, 26].forEach(function (offset) {
        var g = ctx.createLinearGradient(lx + offset - 18, 0, lx + offset + 18, 0);
        g.addColorStop(0, 'rgba(15, 17, 21, 0)');
        g.addColorStop(0.5, 'rgba(15, 17, 21, 0.42)');
        g.addColorStop(1, 'rgba(15, 17, 21, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx + offset - 18, 0, 36, h);

        var rg = rCtx.createLinearGradient(lx + offset - 16, 0, lx + offset + 16, 0);
        rg.addColorStop(0, 'rgba(120, 120, 120, 0)');
        rg.addColorStop(0.5, 'rgba(115, 115, 115, 0.55)');
        rg.addColorStop(1, 'rgba(120, 120, 120, 0)');
        rCtx.fillStyle = rg;
        rCtx.fillRect(lx + offset - 16, 0, 32, h);
      });
    }

    var s = 42;
    for (var k = 0; k < 22000; k++) {
      var px = Math.floor(rand(s++) * w);
      var py = Math.floor(rand(s++) * h);
      var sz = rand(s++) > 0.88 ? 2 : 1;
      var bright = rand(s++);
      if (bright > 0.65) {
        ctx.fillStyle = 'rgba(130, 125, 118, 0.24)';
        bCtx.fillStyle = 'rgba(210, 210, 210, 0.35)';
      } else if (bright < 0.35) {
        ctx.fillStyle = 'rgba(12, 13, 16, 0.32)';
        bCtx.fillStyle = 'rgba(55, 55, 55, 0.35)';
      } else {
        ctx.fillStyle = 'rgba(72, 68, 64, 0.2)';
        bCtx.fillStyle = 'rgba(150, 150, 150, 0.22)';
      }
      ctx.fillRect(px, py, sz, sz);
      bCtx.fillRect(px, py, sz, sz);
    }

    ctx.strokeStyle = 'rgba(12, 12, 14, 0.65)';
    bCtx.strokeStyle = 'rgba(30, 30, 30, 0.7)';
    for (var c = 0; c < 14; c++) {
      var cx = 40 + rand(s++) * (w - 80);
      var cy = rand(s++) * h;
      ctx.lineWidth = 1.2 + rand(s++) * 1.4;
      bCtx.lineWidth = ctx.lineWidth;
      ctx.beginPath();
      bCtx.beginPath();
      ctx.moveTo(cx, cy);
      bCtx.moveTo(cx, cy);
      for (var seg = 0; seg < 6; seg++) {
        cx += (rand(s++) - 0.5) * 34;
        cy += 18 + rand(s++) * 30;
        ctx.lineTo(cx, cy);
        bCtx.lineTo(cx, cy);
      }
      ctx.stroke();
      bCtx.stroke();
    }

    drawWeatheredLine(ctx, 26, 0, 26, h, 8, '#d4b46a', s++);
    drawWeatheredLine(ctx, w - 26, 0, w - 26, h, 8, '#d4b46a', s++);

    var dividerX = [184, 328];
    var dashLen = 68;
    var gapLen = 60;
    for (var d = 0; d < dividerX.length; d++) {
      for (var y = 16; y < h; y += dashLen + gapLen) {
        drawWeatheredLine(ctx, dividerX[d], y, dividerX[d], y + dashLen, 9, '#d6d4cc', s++);
      }
    }

    var map = new THREE.CanvasTexture(colorCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1, 3);
    map.anisotropy = 8;

    var bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(1, 3);

    var roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(1, 3);

    return { map: map, bumpMap: bumpMap, roughnessMap: roughnessMap };
  }

  function drawWeatheredLine(ctx, x1, y1, x2, y2, width, color, seed) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.72;
    ctx.fillRect(x1 - width / 2, y1, width, y2 - y1);

    var s = seed;
    for (var i = 0; i < 42; i++) {
      var px = x1 - width / 2 + rand(s++) * width;
      var py = y1 + rand(s++) * (y2 - y1);
      var pw = 2 + rand(s++) * 4;
      var ph = 3 + rand(s++) * 7;
      ctx.fillStyle = '#25282e';
      ctx.globalAlpha = 0.45 + rand(s++) * 0.45;
      ctx.fillRect(px, py, pw, ph);
    }
    ctx.restore();
  }

  function createConcreteBarrierTextures() {
    var w = 512;
    var h = 256;
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');

    var bump = document.createElement('canvas');
    bump.width = w;
    bump.height = h;
    var bCtx = bump.getContext('2d');

    ctx.fillStyle = '#474540';
    ctx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, w, h);

    var stripeW = 64;
    for (var x = -h; x < w + h; x += stripeW * 2) {
      ctx.fillStyle = '#e2a814';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + stripeW, 0);
      ctx.lineTo(x + stripeW - 44, h);
      ctx.lineTo(x - 44, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1b1d22';
      ctx.beginPath();
      ctx.moveTo(x + stripeW, 0);
      ctx.lineTo(x + stripeW * 2, 0);
      ctx.lineTo(x + stripeW * 2 - 44, h);
      ctx.lineTo(x + stripeW - 44, h);
      ctx.closePath();
      ctx.fill();
    }

    var grime = ctx.createLinearGradient(0, h * 0.45, 0, h);
    grime.addColorStop(0, 'rgba(32, 28, 24, 0)');
    grime.addColorStop(1, 'rgba(32, 28, 24, 0.78)');
    ctx.fillStyle = grime;
    ctx.fillRect(0, 0, w, h);

    var s = 1337;
    for (var i = 0; i < 4500; i++) {
      var px = rand(s++) * w;
      var py = rand(s++) * h;
      var sz = 1 + rand(s++) * 2.5;
      if (rand(s++) > 0.72) {
        ctx.fillStyle = 'rgba(110, 106, 98, 0.35)';
        bCtx.fillStyle = 'rgba(55, 55, 55, 0.5)';
      } else {
        ctx.fillStyle = 'rgba(20, 20, 22, 0.25)';
        bCtx.fillStyle = 'rgba(195, 195, 195, 0.3)';
      }
      ctx.fillRect(px, py, sz, sz);
      bCtx.fillRect(px, py, sz, sz);
    }

    ctx.fillStyle = 'rgba(18, 18, 20, 0.65)';
    bCtx.fillStyle = '#181818';
    for (var j = 128; j < w; j += 128) {
      ctx.fillRect(j, 0, 3, h);
      bCtx.fillRect(j, 0, 4, h);
    }

    var map = new THREE.CanvasTexture(canvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.repeat.set(3, 1);
    map.anisotropy = 4;

    var bumpMap = new THREE.CanvasTexture(bump);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;
    bumpMap.repeat.set(3, 1);

    return { map: map, bumpMap: bumpMap };
  }

  function createBridgeDeckTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#484f59';
    ctx.fillRect(0, 0, 256, 256);

    var s = 900;
    for (var i = 0; i < 1200; i++) {
      ctx.fillStyle = rand(s++) > 0.5 ? 'rgba(92, 65, 45, 0.25)' : 'rgba(28, 32, 38, 0.3)';
      ctx.fillRect(rand(s++) * 256, rand(s++) * 256, 2 + rand(s++) * 8, 2 + rand(s++) * 3);
    }
    ctx.fillStyle = 'rgba(25, 29, 36, 0.45)';
    for (var y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 256, 4);
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    return tex;
  }

  function createGantrySignTexture(title, subtitle, bgHex) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = bgHex || '#0b5d3b';
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 7;
    ctx.strokeRect(8, 8, 496, 144);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 70);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(subtitle, 256, 118);

    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createBillboardTexture(variant) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');

    var themes = [
      { bg: '#0d4a38', accent: '#f59e0b', headline: 'EKO FIBRE 5G', sub: 'FASTER THAN THIRD MAINLAND' },
      { bg: '#7c2d12', accent: '#fde047', headline: 'LA CASERA APPLE', sub: 'CHILL ON THE EXPRESS' },
      { bg: '#1e293b', accent: '#38bdf8', headline: 'GALA SAUSAGE ROLL', sub: 'LAGOS ROAD FUEL' },
      { bg: '#713f12', accent: '#fb923c', headline: 'LASGIDI FM 99.3', sub: 'NONSTOP AFROBEATS LIVE' }
    ];
    var t = themes[variant % themes.length];

    var grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, t.bg);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = t.accent;
    ctx.fillRect(0, 0, 26, 256);
    ctx.beginPath();
    ctx.arc(445, 70, 54, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.headline, 52, 118);

    ctx.fillStyle = t.accent;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(t.sub, 52, 168);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 506, 250);

    var tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  function createBuildingFacadeTexture(wallColor, windowGlow) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 256, 512);

    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (var y = 0; y < 512; y += 64) {
      ctx.fillRect(0, y, 256, 6);
    }

    var s = wallColor.charCodeAt(1) * 19;
    for (var row = 16; row < 480; row += 64) {
      for (var col = 18; col < 224; col += 44) {
        var lit = rand(s++) > 0.68;
        ctx.fillStyle = lit ? windowGlow : '#1b222c';
        ctx.fillRect(col, row, 28, 36);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 2;
        ctx.strokeRect(col, row, 28, 36);
      }
    }

    for (var i = 0; i < 600; i++) {
      ctx.fillStyle = 'rgba(20, 18, 16, 0.14)';
      ctx.fillRect(rand(s++) * 256, rand(s++) * 512, 2, 10 + rand(s++) * 24);
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createDanfoTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 256, 256);

    // Classic Lagos Danfo twin black stripes
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 134, 256, 20);
    ctx.fillRect(0, 164, 256, 12);

    var s = 777;
    for (var i = 0; i < 700; i++) {
      ctx.fillStyle = 'rgba(30,25,20,0.16)';
      ctx.fillRect(rand(s++) * 256, rand(s++) * 256, 3, 2);
    }

    return new THREE.CanvasTexture(canvas);
  }

  function createLicensePlateTexture(plateText) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 96);

    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 88);

    ctx.fillStyle = '#16a34a';
    ctx.fillRect(10, 10, 32, 18);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAGOS STATE', 142, 26);

    ctx.fillStyle = '#1d4ed8';
    ctx.font = '900 36px monospace';
    ctx.fillText(plateText || 'KJA-482XY', 128, 72);

    return new THREE.CanvasTexture(canvas);
  }

  function createBoomBarrierTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    var ctx = canvas.getContext('2d');
    var sw = 32;
    for (var x = -64; x < 320; x += sw * 2) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + sw, 0);
      ctx.lineTo(x + sw - 18, 64);
      ctx.lineTo(x - 18, 64);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(x + sw, 0);
      ctx.lineTo(x + sw * 2, 0);
      ctx.lineTo(x + sw * 2 - 18, 64);
      ctx.lineTo(x + sw - 18, 64);
      ctx.closePath();
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
  }

  function createPotholeTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#262930';
    ctx.fillRect(0, 0, 256, 256);

    // Jagged dark crumbling asphalt rim
    ctx.fillStyle = '#111317';
    ctx.beginPath();
    ctx.ellipse(128, 128, 108, 92, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Muddy rainwater puddle sheen inside pothole
    var g = ctx.createRadialGradient(128, 128, 14, 128, 128, 86);
    g.addColorStop(0, '#4a3d2e');
    g.addColorStop(0.65, '#2b241c');
    g.addColorStop(1, '#0d0e11');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(128, 128, 88, 72, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Specular sky highlight on puddle
    ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
    ctx.beginPath();
    ctx.ellipse(112, 110, 32, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();

    return new THREE.CanvasTexture(canvas);
  }

  function createNairaNoteTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 256, 128);
    grad.addColorStop(0, '#15803d');
    grad.addColorStop(0.5, '#22c55e');
    grad.addColorStop(1, '#166534');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = '#dcfce7';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 244, 116);

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(128, 64, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₦', 128, 66);

    ctx.font = 'bold 20px monospace';
    ctx.fillText('1000', 44, 30);
    ctx.fillText('1000', 212, 98);

    return new THREE.CanvasTexture(canvas);
  }

  return {
    createAsphaltTextures: createAsphaltTextures,
    createConcreteBarrierTextures: createConcreteBarrierTextures,
    createBridgeDeckTexture: createBridgeDeckTexture,
    createGantrySignTexture: createGantrySignTexture,
    createBillboardTexture: createBillboardTexture,
    createBuildingFacadeTexture: createBuildingFacadeTexture,
    createDanfoTexture: createDanfoTexture,
    createLicensePlateTexture: createLicensePlateTexture,
    createBoomBarrierTexture: createBoomBarrierTexture,
    createPotholeTexture: createPotholeTexture,
    createNairaNoteTexture: createNairaNoteTexture
  };
})();
