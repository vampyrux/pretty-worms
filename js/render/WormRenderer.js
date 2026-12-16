// Three.js WormRenderer — Glossy 3D Segmented Worms, Eyes, Leader Crown, Buff Auras, Proximity-Only Badges

import * as THREE from 'three';

export const BADGE_REVEAL_FAR = 20.0; // Hidden beyond this distance
export const BADGE_REVEAL_NEAR = 12.5; // Full opacity inside this distance

export class WormRenderer {
  constructor(scene) {
    this.scene = scene;
    this.wormMeshes = new Map(); // wormId -> visual bundle

    // Shared geometries for high performance
    this.segGeo = new THREE.SphereGeometry(1, 18, 14);
    this.eyeWhiteGeo = new THREE.SphereGeometry(0.28, 12, 10);
    this.eyePupilGeo = new THREE.SphereGeometry(0.15, 10, 8);
    this.cheekGeo = new THREE.SphereGeometry(0.17, 10, 8);
    this.ringGeo = new THREE.RingGeometry(1.15, 1.48, 28);
    this.crownGeo = new THREE.ConeGeometry(0.45, 0.65, 5);

    this.eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    this.eyePupilMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.15 });
    this.crownMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      roughness: 0.25,
      metalness: 0.75,
      emissive: 0xffaa00,
      emissiveIntensity: 0.25,
    });
    this.speedRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    this.powerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    this.shieldMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.35,
      roughness: 0.1,
      metalness: 0.1,
    });
  }

  _createWormBundle(worm) {
    const root = new THREE.Group();
    this.scene.add(root);

    // Pre-create glossy materials matching the worm's skin palette
    const segmentMats = worm.skin.colors.map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(hex),
          roughness: 0.24,
          metalness: 0.05,
          clearcoat: 0.75,
          clearcoatRoughness: 0.18,
        })
    );

    // Head extras (eyes, rosy cheeks, leader crown, buff rings)
    const headExtras = new THREE.Group();
    root.add(headExtras);

    const leftEye = new THREE.Mesh(this.eyeWhiteGeo, this.eyeWhiteMat);
    leftEye.position.set(0.58, 0.45, -0.45);
    const leftPupil = new THREE.Mesh(this.eyePupilGeo, this.eyePupilMat);
    leftPupil.position.set(0.76, 0.47, -0.45);

    const rightEye = new THREE.Mesh(this.eyeWhiteGeo, this.eyeWhiteMat);
    rightEye.position.set(0.58, 0.45, 0.45);
    const rightPupil = new THREE.Mesh(this.eyePupilGeo, this.eyePupilMat);
    rightPupil.position.set(0.76, 0.47, 0.45);

    const cheekMat = new THREE.MeshStandardMaterial({
      color: worm.skin.cheekColor || '#ff6b9d',
      roughness: 0.4,
    });
    const leftCheek = new THREE.Mesh(this.cheekGeo, cheekMat);
    leftCheek.scale.set(0.8, 0.55, 1.0);
    leftCheek.position.set(0.42, 0.12, -0.78);

    const rightCheek = new THREE.Mesh(this.cheekGeo, cheekMat);
    rightCheek.scale.set(0.8, 0.55, 1.0);
    rightCheek.position.set(0.42, 0.12, 0.78);

    // Leader crown
    const crown = new THREE.Mesh(this.crownGeo, this.crownMat);
    crown.position.set(0, 1.38, 0);
    crown.visible = false;

    // Buff ground rings
    const speedRing = new THREE.Mesh(this.ringGeo, this.speedRingMat);
    speedRing.rotation.x = -Math.PI / 2;
    speedRing.position.y = -0.6;
    speedRing.visible = false;

    const powerRing = new THREE.Mesh(this.ringGeo, this.powerRingMat);
    powerRing.rotation.x = -Math.PI / 2;
    powerRing.position.y = -0.55;
    powerRing.scale.setScalar(1.25);
    powerRing.visible = false;

    const shieldBubble = new THREE.Mesh(this.segGeo, this.shieldMat);
    shieldBubble.scale.setScalar(1.38);
    shieldBubble.visible = false;

    headExtras.add(
      leftEye,
      leftPupil,
      rightEye,
      rightPupil,
      leftCheek,
      rightCheek,
      crown,
      speedRing,
      powerRing,
      shieldBubble
    );

    // Floating proximity-gated badge sprite
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 192;
    badgeCanvas.height = 96;
    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    badgeTex.colorSpace = THREE.SRGBColorSpace;
    const badgeMat = new THREE.SpriteMaterial({
      map: badgeTex,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    const badgeSprite = new THREE.Sprite(badgeMat);
    badgeSprite.scale.set(3.4, 1.7, 1);
    badgeSprite.renderOrder = 10;
    root.add(badgeSprite);

    return {
      worm,
      root,
      headExtras,
      crown,
      speedRing,
      powerRing,
      shieldBubble,
      segmentMats,
      segmentMeshes: [],
      badgeCanvas,
      badgeTex,
      badgeMat,
      badgeSprite,
      lastBadgeKey: '',
    };
  }

  _drawBadge(bundle, threatState) {
    const { worm, badgeCanvas, badgeTex } = bundle;
    const isPowered = worm.powerTimer > 0;
    const key = `${worm.length}|${isPowered ? 1 : 0}|${threatState}|${worm.isPlayer ? worm.name : ''}`;
    if (bundle.lastBadgeKey === key) return;
    bundle.lastBadgeKey = key;

    const ctx = badgeCanvas.getContext('2d');
    ctx.clearRect(0, 0, badgeCanvas.width, badgeCanvas.height);

    // Pill background
    let borderColor = '#ffffff';
    let bgColor = 'rgba(20, 22, 38, 0.78)';
    if (threatState === 'smaller') {
      borderColor = '#4ade80'; // Safe to break!
    } else if (threatState === 'bigger') {
      borderColor = '#fb7185'; // Danger!
      bgColor = 'rgba(65, 16, 28, 0.84)';
    } else if (threatState === 'equal') {
      borderColor = '#fbbf24';
    } else if (threatState === 'self') {
      borderColor = '#38bdf8';
    }

    const w = 152;
    const h = 58;
    const x = (badgeCanvas.width - w) / 2;
    const y = (badgeCanvas.height - h) / 2;

    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = isPowered ? `${worm.length} ⚡2×` : `${worm.length}`;
    ctx.fillText(label, badgeCanvas.width / 2, badgeCanvas.height / 2 + 1);

    badgeTex.needsUpdate = true;
  }

  sync(worms, elapsed) {
    const activeIds = new Set();

    // Find current #1 leader length
    let leaderId = -1;
    let maxLen = 0;
    for (let i = 0; i < worms.length; i++) {
      const w = worms[i];
      if (w.alive && w.length > maxLen) {
        maxLen = w.length;
        leaderId = w.id;
      }
    }

    for (let i = 0; i < worms.length; i++) {
      const worm = worms[i];
      if (!worm.alive) {
        const existing = this.wormMeshes.get(worm.id);
        if (existing) existing.root.visible = false;
        continue;
      }

      activeIds.add(worm.id);
      let bundle = this.wormMeshes.get(worm.id);
      if (!bundle) {
        bundle = this._createWormBundle(worm);
        this.wormMeshes.set(worm.id, bundle);
      }
      bundle.worm = worm;
      bundle.root.visible = true;

      // Ensure enough segment meshes
      const needed = worm.segments.length;
      while (bundle.segmentMeshes.length < needed) {
        const idx = bundle.segmentMeshes.length;
        const mat = bundle.segmentMats[idx % bundle.segmentMats.length];
        const mesh = new THREE.Mesh(this.segGeo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        bundle.root.add(mesh);
        bundle.segmentMeshes.push(mesh);
      }

      // Position & scale each segment with subtle organic wiggle
      const isPowered = worm.powerTimer > 0;
      const isShielded = worm.spawnShieldTimer > 0;
      const shieldPulse = isShielded ? 0.55 + Math.sin(elapsed * 16) * 0.25 : 1.0;

      for (let m = 0; m < bundle.segmentMats.length; m++) {
        const mat = bundle.segmentMats[m];
        mat.transparent = isShielded;
        mat.opacity = shieldPulse;
        if (isPowered) {
          mat.emissive.setHex(0xe879f9);
          mat.emissiveIntensity = 0.28 + Math.sin(elapsed * 10) * 0.12;
        } else if (worm.speedTimer > 0) {
          mat.emissive.setHex(0xfbbf24);
          mat.emissiveIntensity = 0.18;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      }

      for (let s = 0; s < bundle.segmentMeshes.length; s++) {
        const mesh = bundle.segmentMeshes[s];
        if (s < needed) {
          mesh.visible = true;
          const seg = worm.segments[s];
          const r = worm.getSegmentRadius(s);
          const bob = Math.sin(elapsed * 8 - s * 0.6) * 0.08;
          mesh.position.set(seg.x, r + bob, seg.z);
          mesh.scale.setScalar(r);
        } else {
          mesh.visible = false;
        }
      }

      // Position head extras (eyes, cheeks, crown, rings)
      const headR = worm.getHeadRadius();
      bundle.headExtras.position.set(worm.x, headR, worm.z);
      bundle.headExtras.scale.setScalar(headR);
      bundle.headExtras.rotation.y = -worm.angle;

      bundle.crown.visible = worm.id === leaderId && worm.length >= 6;
      if (bundle.crown.visible) {
        bundle.crown.rotation.y = elapsed * 2.2;
        bundle.crown.position.y = 1.38 + Math.sin(elapsed * 5) * 0.08;
      }

      bundle.speedRing.visible = worm.speedTimer > 0;
      if (bundle.speedRing.visible) {
        bundle.speedRing.rotation.z = elapsed * 6;
      }

      bundle.powerRing.visible = isPowered;
      if (bundle.powerRing.visible) {
        bundle.powerRing.rotation.z = -elapsed * 5;
        const pulse = 1.2 + Math.sin(elapsed * 9) * 0.14;
        bundle.powerRing.scale.setScalar(pulse);
      }

      bundle.shieldBubble.visible = isShielded;

      // Badge position above head
      bundle.badgeSprite.position.set(worm.x, headR * 2.35 + 1.1, worm.z);
    }

    // Remove meshes for worms no longer in simulation
    for (const [id, bundle] of this.wormMeshes.entries()) {
      if (!activeIds.has(id)) {
        // Check if worm still exists as dead player or was pruned
        const stillTracked = worms.some((w) => w.id === id);
        if (!stillTracked) {
          this.scene.remove(bundle.root);
          bundle.badgeTex.dispose();
          bundle.badgeMat.dispose();
          this.wormMeshes.delete(id);
        }
      }
    }
  }

  // Called per-camera viewport so badges ONLY appear when rival worms come close!
  updateBadgesForViewer(viewerWorm) {
    for (const bundle of this.wormMeshes.values()) {
      const w = bundle.worm;
      if (!w || !w.alive || !bundle.root.visible) {
        bundle.badgeMat.opacity = 0;
        continue;
      }

      // Always keep own player's badge subtle & visible
      if (viewerWorm && w.id === viewerWorm.id) {
        this._drawBadge(bundle, 'self');
        bundle.badgeMat.opacity = 0.88;
        continue;
      }

      if (!viewerWorm || !viewerWorm.alive) {
        bundle.badgeMat.opacity = 0;
        continue;
      }

      const dist = Math.hypot(w.x - viewerWorm.x, w.z - viewerWorm.z);
      if (dist >= BADGE_REVEAL_FAR) {
        bundle.badgeMat.opacity = 0;
        continue;
      }

      // Smooth fade-in only when coming close
      const alpha =
        dist <= BADGE_REVEAL_NEAR
          ? 0.96
          : (BADGE_REVEAL_FAR - dist) / (BADGE_REVEAL_FAR - BADGE_REVEAL_NEAR);

      const myPow = viewerWorm.getEffectivePower();
      const otherPow = w.getEffectivePower();
      let threat = 'equal';
      if (otherPow < myPow) threat = 'smaller';
      else if (otherPow > myPow) threat = 'bigger';

      this._drawBadge(bundle, threat);
      bundle.badgeMat.opacity = alpha;
    }
  }

  clear() {
    for (const bundle of this.wormMeshes.values()) {
      this.scene.remove(bundle.root);
      bundle.badgeTex.dispose();
      bundle.badgeMat.dispose();
    }
    this.wormMeshes.clear();
  }
}
