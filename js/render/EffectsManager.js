// Three.js EffectsManager — 3D Particle Bursts for Eating, Clash Breaks, Bounces & Speed Trails

import * as THREE from 'three';

export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.geo = new THREE.SphereGeometry(0.24, 8, 6);
  }

  spawnBurst(x, z, colorHex = '#ffffff', count = 14, speed = 10, life = 0.65) {
    const color = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.position.set(x, 0.8 + Math.random() * 0.5, z);

      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.85);
      const vy = 3.5 + Math.random() * 6.5;

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vx: Math.cos(angle) * spd,
        vy,
        vz: Math.sin(angle) * spd,
        life,
        maxLife: life,
        scale: 0.7 + Math.random() * 0.8,
      });
    }
  }

  spawnSparkle(x, z, colorHex = '#fde047') {
    this.spawnBurst(x, z, colorHex, 2, 3.2, 0.35);
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }

      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.15, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;

      const t = p.life / p.maxLife;
      p.mat.opacity = t;
      p.mesh.scale.setScalar(p.scale * (0.4 + t * 0.6));
    }
  }

  clear() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mat.dispose();
    }
    this.particles = [];
  }
}
