// Three.js ItemRenderer — Visually Distinct 3D Flowers, Speckled Eggs, Luminous Burst Spheres, Speed & Power Crystals

import * as THREE from 'three';

export class ItemRenderer {
  constructor(scene) {
    this.scene = scene;
    this.itemMeshes = new Map(); // itemId -> THREE.Group

    // Shared geometries
    this.petalGeo = new THREE.SphereGeometry(0.26, 8, 8);
    this.pistilGeo = new THREE.SphereGeometry(0.22, 10, 8);
    this.eggGeo = new THREE.SphereGeometry(0.46, 14, 12);
    this.burstCoreGeo = new THREE.IcosahedronGeometry(0.52, 1);
    this.burstHaloGeo = new THREE.TorusGeometry(0.72, 0.075, 8, 24);
    this.speedStarGeo = new THREE.OctahedronGeometry(0.62, 0);
    this.powerGemGeo = new THREE.OctahedronGeometry(0.68, 0);
    this.orbitDotGeo = new THREE.SphereGeometry(0.14, 8, 8);
    this.groundHaloGeo = new THREE.RingGeometry(0.68, 0.95, 24);

    // Speckled texture for standard eggs so they look unmistakably like natural eggs
    this.eggTexture = this._createSpeckledEggTexture();
    this.pistilMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.35,
      emissive: 0xffaa00,
      emissiveIntensity: 0.15,
    });
  }

  _createSpeckledEggTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);

    // Soft organic speckles
    ctx.fillStyle = 'rgba(130, 105, 95, 0.32)';
    const spots = [
      [22, 34, 5], [48, 24, 4], [84, 40, 6], [108, 30, 4],
      [30, 72, 6], [64, 62, 5], [96, 78, 5], [18, 104, 4],
      [54, 98, 6], [88, 106, 4], [114, 92, 5],
    ];
    for (const [x, y, r] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createMeshForItem(item) {
    const group = new THREE.Group();

    if (item.type === 'flower') {
      const petalMat = new THREE.MeshStandardMaterial({
        color: item.petalColor || '#ff7eb3',
        roughness: 0.35,
      });
      const flowerHead = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(this.petalGeo, petalMat);
        petal.scale.set(1.15, 0.55, 0.85);
        petal.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
        petal.rotation.y = -a;
        flowerHead.add(petal);
      }
      const pistil = new THREE.Mesh(this.pistilGeo, this.pistilMat);
      pistil.position.y = 0.08;
      flowerHead.add(pistil);
      flowerHead.position.y = 0.52;
      group.add(flowerHead);
      group.userData.spinTarget = flowerHead;
    } else if (item.type === 'egg') {
      // Standard speckled pastel ovoid egg
      const eggMat = new THREE.MeshPhysicalMaterial({
        color: item.color || '#fff5d6',
        map: this.eggTexture,
        roughness: 0.28,
        clearcoat: 0.5,
      });
      const egg = new THREE.Mesh(this.eggGeo, eggMat);
      egg.scale.set(0.84, 1.18, 0.84);
      egg.position.y = 0.58;
      egg.castShadow = true;
      group.add(egg);
      group.userData.wobbleTarget = egg;
    } else if (item.type === 'burst') {
      // Visually DISTINCT luminous colored burst sphere with glowing tilted energy ring
      const burstColor = new THREE.Color(item.color || '#ff77aa');
      const coreMat = new THREE.MeshStandardMaterial({
        color: burstColor,
        emissive: burstColor,
        emissiveIntensity: 0.58,
        roughness: 0.15,
        metalness: 0.25,
      });
      const core = new THREE.Mesh(this.burstCoreGeo, coreMat);
      core.position.y = 0.72;
      group.add(core);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
      });
      const halo = new THREE.Mesh(this.burstHaloGeo, haloMat);
      halo.position.y = 0.72;
      halo.rotation.x = Math.PI * 0.38;
      group.add(halo);

      group.userData.burstCore = core;
      group.userData.burstHalo = halo;
    } else if (item.type === 'speed') {
      // Golden Speed Boost Crystal
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.6,
        roughness: 0.15,
        metalness: 0.4,
      });
      const star = new THREE.Mesh(this.speedStarGeo, starMat);
      star.scale.set(0.8, 1.35, 0.8);
      star.position.y = 1.05;
      star.castShadow = true;
      group.add(star);

      const ring = new THREE.Mesh(
        this.groundHaloGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      group.add(ring);
      group.userData.powerCrystal = star;
      group.userData.groundRing = ring;
    } else if (item.type === 'power') {
      // Radiant Magenta/Violet Power Surge Gem (2x Clash Power)
      const gemMat = new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xc026d3,
        emissiveIntensity: 0.65,
        roughness: 0.12,
        metalness: 0.45,
      });
      const gem = new THREE.Mesh(this.powerGemGeo, gemMat);
      gem.scale.set(1.0, 1.25, 1.0);
      gem.position.y = 1.1;
      gem.castShadow = true;
      group.add(gem);

      // Twin orbiting sparkles
      const orbitGroup = new THREE.Group();
      orbitGroup.position.y = 1.1;
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const dot1 = new THREE.Mesh(this.orbitDotGeo, dotMat);
      dot1.position.set(0.95, 0, 0);
      const dot2 = new THREE.Mesh(this.orbitDotGeo, dotMat);
      dot2.position.set(-0.95, 0, 0);
      orbitGroup.add(dot1, dot2);
      group.add(orbitGroup);

      const ring = new THREE.Mesh(
        this.groundHaloGeo,
        new THREE.MeshBasicMaterial({
          color: 0xe879f9,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      group.add(ring);
      group.userData.powerCrystal = gem;
      group.userData.orbitGroup = orbitGroup;
      group.userData.groundRing = ring;
    }

    group.position.set(item.x, 0, item.z);
    this.scene.add(group);
    return group;
  }

  sync(items, elapsed) {
    const activeIds = new Set();

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.active) continue;
      activeIds.add(item.id);

      let mesh = this.itemMeshes.get(item.id);
      if (!mesh) {
        mesh = this._createMeshForItem(item);
        this.itemMeshes.set(item.id, mesh);
      }

      mesh.position.x = item.x;
      mesh.position.z = item.z;

      const t = elapsed * 2.8 + item.phase;
      if (item.type === 'flower' && mesh.userData.spinTarget) {
        mesh.userData.spinTarget.rotation.y = t * 0.5;
        mesh.userData.spinTarget.position.y = 0.52 + Math.sin(t) * 0.12;
      } else if (item.type === 'egg' && mesh.userData.wobbleTarget) {
        mesh.userData.wobbleTarget.rotation.z = Math.sin(t * 0.9) * 0.14;
        mesh.userData.wobbleTarget.position.y = 0.58 + Math.abs(Math.sin(t * 0.8)) * 0.08;
      } else if (item.type === 'burst' && mesh.userData.burstCore) {
        const pulse = 1.0 + Math.sin(t * 2.2) * 0.14;
        mesh.userData.burstCore.scale.setScalar(pulse);
        mesh.userData.burstCore.rotation.y = t * 1.4;
        mesh.userData.burstCore.position.y = 0.72 + Math.sin(t * 1.5) * 0.16;
        mesh.userData.burstHalo.rotation.z = t * 2.2;
        mesh.userData.burstHalo.position.y = mesh.userData.burstCore.position.y;
      } else if ((item.type === 'speed' || item.type === 'power') && mesh.userData.powerCrystal) {
        mesh.userData.powerCrystal.rotation.y = t * 1.2;
        mesh.userData.powerCrystal.position.y = 1.1 + Math.sin(t * 1.3) * 0.22;
        if (mesh.userData.orbitGroup) {
          mesh.userData.orbitGroup.rotation.y = -t * 1.8;
          mesh.userData.orbitGroup.position.y = mesh.userData.powerCrystal.position.y;
        }
        if (mesh.userData.groundRing) {
          const s = 1.0 + Math.sin(t * 1.6) * 0.15;
          mesh.userData.groundRing.scale.setScalar(s);
        }
      }
    }

    // Remove meshes for picked / expired items
    for (const [id, mesh] of this.itemMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.itemMeshes.delete(id);
      }
    }
  }

  clear() {
    for (const mesh of this.itemMeshes.values()) {
      this.scene.remove(mesh);
    }
    this.itemMeshes.clear();
  }
}
