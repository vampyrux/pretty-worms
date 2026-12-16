// Three.js SceneManager — Lighting, Biome Arenas, Obstacles, 1P Full & 2P Split-Screen Cameras

import * as THREE from 'three';

export class SceneManager {
  constructor(container) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    container.appendChild(this.renderer.domElement);

    // Dual cameras for 1P (uses cameras[0]) and 2P split-screen (cameras[0] & cameras[1])
    this.cameras = [
      new THREE.PerspectiveCamera(48, 1, 0.5, 460),
      new THREE.PerspectiveCamera(48, 1, 0.5, 460),
    ];
    this.cameraTargets = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, 0),
    ];

    this.arenaGroup = new THREE.Group();
    this.scene.add(this.arenaGroup);

    this._setupLights();
    this.resize();
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x99b898, 1.05);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff9f0, 1.25);
    this.dirLight.position.set(35, 65, 35);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 320;
    const d = 160;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.DirectionalLight(0xd8e8ff, 0.45);
    this.rimLight.position.set(-40, 30, -40);
    this.scene.add(this.rimLight);
  }

  _createFloorTexture(biome) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = biome.groundColor;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft tile pattern for crisp motion perception on the 2D plane
    const tile = 64;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        if (((x / tile + y / tile) & 1) === 0) {
          ctx.fillStyle = biome.groundAccent;
          ctx.globalAlpha = 0.22;
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }

    // Soft grid lines
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = biome.gridColor;
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += tile) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Tiny decorative dots
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ffffff';
    for (let y = 32; y < 512; y += tile) {
      for (let x = 32; x < 512; x += tile) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 24);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildArena(level) {
    // Clear previous arena geometry
    while (this.arenaGroup.children.length > 0) {
      const child = this.arenaGroup.children[0];
      this.arenaGroup.remove(child);
    }

    const { biome, arenaRadius, obstacles } = level;

    this.scene.background = new THREE.Color(biome.skyColor);
    this.scene.fog = new THREE.Fog(biome.fogColor, 95, 290);

    // Outer ambient sea/base plane below arena
    const baseGeo = new THREE.CircleGeometry(arenaRadius + 90, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      color: biome.borderColor,
      roughness: 0.9,
      metalness: 0.05,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.rotation.x = -Math.PI / 2;
    baseMesh.position.y = -0.6;
    this.arenaGroup.add(baseMesh);

    // Main circular 2D gameplay floor
    const floorTex = this._createFloorTexture(biome);
    const floorGeo = new THREE.CircleGeometry(arenaRadius, 72);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.82,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    this.arenaGroup.add(floorMesh);

    // 3D Raised Perimeter Ring
    const ringGeo = new THREE.TorusGeometry(arenaRadius + 0.6, 0.9, 14, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: biome.borderColor,
      roughness: 0.45,
      metalness: 0.12,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.45;
    ringMesh.receiveShadow = true;
    ringMesh.castShadow = true;
    this.arenaGroup.add(ringMesh);

    // Perimeter decorative posts around the boundary
    const postCount = Math.round(arenaRadius * 0.75);
    const postGeo = new THREE.SphereGeometry(1.15, 10, 10);
    const postMat = new THREE.MeshStandardMaterial({
      color: biome.obstacleAccent,
      roughness: 0.4,
      metalness: 0.1,
    });
    for (let i = 0; i < postCount; i++) {
      const a = (i / postCount) * Math.PI * 2;
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(
        Math.cos(a) * (arenaRadius + 1.2),
        1.1,
        Math.sin(a) * (arenaRadius + 1.2)
      );
      post.scale.set(1, 0.85, 1);
      post.castShadow = true;
      this.arenaGroup.add(post);
    }

    // 3D Biome Obstacles
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const mesh = this._createObstacleMesh(obs, biome);
      mesh.position.set(obs.x, 0, obs.z);
      mesh.rotation.y = obs.rotation || 0;
      this.arenaGroup.add(mesh);
    }

    // Reset cameras to center
    this.cameraTargets[0].set(0, 0, 0);
    this.cameraTargets[1].set(0, 0, 0);
  }

  _createObstacleMesh(obs, biome) {
    const group = new THREE.Group();
    const r = obs.radius;
    const h = obs.height || 3.2;

    const mainMat = new THREE.MeshStandardMaterial({
      color: biome.obstacleColor,
      roughness: 0.45,
      metalness: biome.obstacleType === 'crystal' || biome.obstacleType === 'iceberg' ? 0.35 : 0.08,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: biome.obstacleAccent,
      roughness: 0.35,
      metalness: 0.15,
      emissive: biome.obstacleType === 'mushroom' || biome.obstacleType === 'crystal' ? biome.obstacleAccent : 0x000000,
      emissiveIntensity: biome.obstacleType === 'mushroom' || biome.obstacleType === 'crystal' ? 0.28 : 0,
    });

    if (biome.obstacleType === 'crystal' || biome.obstacleType === 'iceberg') {
      const main = new THREE.Mesh(new THREE.ConeGeometry(r * 0.9, h * 1.4, 6), mainMat);
      main.position.y = h * 0.7;
      main.castShadow = true;
      main.receiveShadow = true;
      group.add(main);

      const shard = new THREE.Mesh(new THREE.ConeGeometry(r * 0.48, h * 0.9, 5), accentMat);
      shard.position.set(r * 0.45, h * 0.4, r * 0.2);
      shard.rotation.z = -0.25;
      shard.castShadow = true;
      group.add(shard);
    } else if (biome.obstacleType === 'mushroom') {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.55, h * 0.65, 12), new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.7 }));
      stem.position.y = h * 0.32;
      stem.castShadow = true;
      group.add(stem);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mainMat);
      cap.position.y = h * 0.58;
      cap.castShadow = true;
      group.add(cap);

      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const spot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 8, 8), accentMat);
        spot.position.set(Math.cos(a) * r * 0.6, h * 0.92, Math.sin(a) * r * 0.6);
        group.add(spot);
      }
    } else if (biome.obstacleType === 'hexPillar' || biome.obstacleType === 'pillar') {
      const segs = biome.obstacleType === 'hexPillar' ? 6 : 12;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.96, h, segs), mainMat);
      body.position.y = h * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.38, segs), accentMat);
      cap.position.y = h + 0.15;
      cap.castShadow = true;
      group.add(cap);
    } else if (biome.obstacleType === 'bamboo') {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.32, h * (1.0 + k * 0.18), 10), mainMat);
        stalk.position.set(Math.cos(a) * r * 0.42, (h * (1.0 + k * 0.18)) * 0.5, Math.sin(a) * r * 0.42);
        stalk.castShadow = true;
        group.add(stalk);
      }
    } else {
      // Rounded decorative rock / bush / coral cluster
      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.92, 1), mainMat);
      base.scale.set(1, 0.72, 1);
      base.position.y = r * 0.58;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const top = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 10, 10), accentMat);
      top.position.set(r * 0.3, r * 0.98, -r * 0.18);
      top.castShadow = true;
      group.add(top);
    }

    // Soft base ring on the 2D ground so exact collision radius is clearly readable
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.92, r * 1.04, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    return group;
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.width = w;
    this.height = h;
  }

  updateCameraForWorm(camIndex, worm, dt) {
    const cam = this.cameras[camIndex];
    const target = this.cameraTargets[camIndex];

    const tx = worm ? worm.x : 0;
    const tz = worm ? worm.z : 0;
    const smooth = 1 - Math.exp(-7.5 * dt);
    target.x += (tx - target.x) * smooth;
    target.z += (tz - target.z) * smooth;

    const wormLen = worm ? worm.length : 5;
    const zoomExtra = Math.min(18, Math.sqrt(Math.max(0, wormLen - 5)) * 2.1);
    const height = 27 + zoomExtra;
    const backOffset = 15 + zoomExtra * 0.55;

    cam.position.set(target.x, height, target.z + backOffset);
    cam.lookAt(target.x, 0, target.z);
  }

  render(playerCount, players, wormRenderer, dt) {
    const w = this.width || window.innerWidth;
    const h = this.height || window.innerHeight;

    if (playerCount === 1) {
      const p1 = players[0];
      this.updateCameraForWorm(0, p1, dt);
      const cam = this.cameras[0];
      cam.aspect = w / h;
      cam.updateProjectionMatrix();

      if (wormRenderer) {
        wormRenderer.updateBadgesForViewer(p1);
      }

      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
      this.renderer.render(this.scene, cam);
    } else {
      // 2-Player vertical split-screen
      const halfW = Math.floor(w / 2);
      this.renderer.setScissorTest(true);

      for (let i = 0; i < 2; i++) {
        const p = players[i];
        this.updateCameraForWorm(i, p, dt);
        const cam = this.cameras[i];
        const vw = i === 0 ? halfW : w - halfW;
        const vx = i === 0 ? 0 : halfW;

        cam.aspect = vw / h;
        cam.updateProjectionMatrix();

        if (wormRenderer) {
          wormRenderer.updateBadgesForViewer(p);
        }

        this.renderer.setViewport(vx, 0, vw, h);
        this.renderer.setScissor(vx, 0, vw, h);
        this.renderer.render(this.scene, cam);
      }

      this.renderer.setScissorTest(false);
    }
  }
}
