import * as THREE from 'three';
import { CORRIDOR_LINKS, type LinkData, BUILDING_NODES } from './buildingNodes';

export class DataCorridors {
  public scene: THREE.Scene;
  public corridorTubes: Map<string, { tubeMesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; link: LinkData }> = new Map();
  public packetMesh: THREE.Group;
  public packetLight: THREE.PointLight;
  public activeCurve: THREE.CatmullRomCurve3 | null = null;
  public packetProgress: number = 0;
  public isPacketMoving: boolean = false;
  private onStepComplete: (() => void) | null = null;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Create 3D Packet Group
    this.packetMesh = new THREE.Group();

    // Sleek Data Packet
    const orbGeo = new THREE.SphereGeometry(0.5, 32, 32);
    const orbMat = new THREE.MeshBasicMaterial({
      color: '#ffffff'
    });
    const orb = new THREE.Mesh(orbGeo, orbMat);
    this.packetMesh.add(orb);

    // Glowing Trail/Aura
    const auraGeo = new THREE.SphereGeometry(1.2, 32, 32);
    const auraMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.15,
    });
    const aura = new THREE.Mesh(auraGeo, auraMat);
    this.packetMesh.add(aura);

    // Dynamic Point Light
    this.packetLight = new THREE.PointLight('#ffffff', 3, 25);
    this.packetMesh.add(this.packetLight);

    this.packetMesh.visible = false;
    this.scene.add(this.packetMesh);

    this.buildCorridors();
  }

  // Build sleek elegant lines
  private buildCorridors() {
    CORRIDOR_LINKS.forEach((link) => {
      const nodeA = BUILDING_NODES[link.from];
      const nodeB = BUILDING_NODES[link.to];

      if (!nodeA || !nodeB) return;

      const p1 = new THREE.Vector3(nodeA.pos.x, nodeA.size.height + 2, nodeA.pos.z);
      const p2 = new THREE.Vector3(nodeB.pos.x, nodeB.size.height + 2, nodeB.pos.z);

      const dist = p1.distanceTo(p2);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      mid.y += Math.min(dist * 0.25, 12);

      const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
      
      // Thin, elegant tube
      const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.15, 8, false);

      const tubeMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffffff',
        emissiveIntensity: 0.1,
        transparent: true,
        opacity: link.dashed ? 0.1 : 0.25,
        depthWrite: false
      });

      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      this.scene.add(tubeMesh);

      const linkKey = `${link.from}->${link.to}`;
      this.corridorTubes.set(linkKey, { tubeMesh, curve, link });

      this.addCorridorLabel(link.label, mid);
    });
  }

  private addCorridorLabel(text: string, pos: THREE.Vector3) {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = 'rgba(10, 10, 10, 0.8)';
    ctx.beginPath();
    ctx.roundRect(0, 0, 400, 64, 8);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '400 20px "JetBrains Mono", "Fira Code", monospace';
    ctx.fillStyle = '#A0A0A0';
    ctx.textAlign = 'center';
    ctx.fillText(text, 200, 40);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    
    const planeGeo = new THREE.PlaneGeometry(8, 1.28);
    const planeMat = new THREE.MeshBasicMaterial({ 
      map: tex, 
      transparent: true, 
      side: THREE.DoubleSide,
      depthTest: false 
    });
    
    const mesh = new THREE.Mesh(planeGeo, planeMat);
    mesh.position.copy(pos);
    mesh.position.y += 1.5;
    this.scene.add(mesh);
  }

  public sendPacket(fromId: string, toId: string, colorHex: string = '#ffffff', durationMs: number = 800, callback?: () => void) {
    const key = `${fromId}->${toId}`;
    const corridor = this.corridorTubes.get(key);

    if (!corridor) {
      const nodeA = BUILDING_NODES[fromId];
      const nodeB = BUILDING_NODES[toId];
      if (nodeA && nodeB) {
        const p1 = new THREE.Vector3(nodeA.pos.x, nodeA.size.height + 2, nodeA.pos.z);
        const p2 = new THREE.Vector3(nodeB.pos.x, nodeB.size.height + 2, nodeB.pos.z);
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        mid.y += 12;
        this.activeCurve = new THREE.CatmullRomCurve3([p1, mid, p2]);
      } else {
        if (callback) callback();
        return;
      }
    } else {
      this.activeCurve = corridor.curve;

      const mat = corridor.tubeMesh.material as THREE.MeshStandardMaterial;
      mat.emissive.set(colorHex);
      mat.emissiveIntensity = 2.0;
      mat.opacity = 0.8;
      
      setTimeout(() => {
        mat.emissive.set('#ffffff');
        mat.emissiveIntensity = 0.1;
        mat.opacity = corridor.link.dashed ? 0.1 : 0.25;
      }, durationMs);
    }

    const orbMat = (this.packetMesh.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    orbMat.color.set(colorHex);
    
    const auraMat = (this.packetMesh.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial;
    auraMat.color.set(colorHex);
    
    this.packetLight.color.set(colorHex);

    this.packetProgress = 0;
    this.isPacketMoving = true;
    this.packetMesh.visible = true;
    this.onStepComplete = callback || null;
  }

  public update(delta: number) {
    if (!this.isPacketMoving || !this.activeCurve) return;

    this.packetProgress += delta * 1.5;
    if (this.packetProgress >= 1.0) {
      this.packetProgress = 1.0;
      this.isPacketMoving = false;
      this.packetMesh.visible = false;

      if (this.onStepComplete) {
        const cb = this.onStepComplete;
        this.onStepComplete = null;
        cb();
      }
      return;
    }

    const currentPos = this.activeCurve.getPoint(this.packetProgress);
    this.packetMesh.position.copy(currentPos);
  }
}
