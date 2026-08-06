import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

import './style.css';
import { CityBuilder } from './cityBuilder';
import { DataCorridors } from './dataCorridors';
import { PacketSimulator } from './packetSimulator';
import { PostProcessingManager } from './postProcessing';
import { HUDManager } from './ui/hud';
import { BuildingCardManager } from './ui/buildingCard';
import { ArchitecturePanelManager } from './ui/architecturePanel';
import { BUILDING_NODES } from './buildingNodes';

class App {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private cityBuilder: CityBuilder;
  private corridors: DataCorridors;
  private simulator: PacketSimulator;
  private postProcessing: PostProcessingManager;

  private hud: HUDManager;
  private cardManager: BuildingCardManager;
  private archPanel: ArchitecturePanelManager;

  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;
  private clock: THREE.Clock;
  private hoveredNodeId: string | null = null;

  constructor() {
    let canvasEl = document.getElementById('webgl-canvas') as HTMLCanvasElement;
    if (!canvasEl) {
      canvasEl = document.createElement('canvas');
      canvasEl.id = 'webgl-canvas';
      document.body.appendChild(canvasEl);
    }
    this.canvas = canvasEl;

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    // 1. Scene Setup
    this.scene = new THREE.Scene();

    // 2. Camera Setup
    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 1000);
    this.camera.position.set(0, 80, 120);

    // 3. WebGL Renderer
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.1;
    } catch (e) {
      document.body.innerHTML = `
        <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #050505; color: #fff; font-family: 'Inter', sans-serif; text-align: center; padding: 2rem;">
          <h1 style="margin-bottom: 1rem; color: #ff4444;">WebGL Error</h1>
          <p style="max-width: 600px; line-height: 1.6; color: #aaa;">
            Your browser or device does not support WebGL, or hardware acceleration is disabled. <br/><br/>
            <strong>How to fix:</strong> Please go to your browser settings and ensure "Use hardware acceleration when available" is turned on. If you are using a Virtual Machine or Remote Desktop, you may need to enable 3D acceleration in the VM settings.
          </p>
        </div>
      `;
      throw e;
    }

    // 4. Orbit Controls
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.02; // Prevent going under ground
    this.controls.target.set(0, 10, 0);

    // 5. Post Processing
    this.postProcessing = new PostProcessingManager(this.renderer, this.scene, this.camera);

    // 6. Build City & Corridors
    this.cityBuilder = new CityBuilder(this.scene);
    this.cityBuilder.buildCity();

    this.corridors = new DataCorridors(this.scene);

    // 7. Managers
    this.cardManager = new BuildingCardManager();
    this.archPanel = new ArchitecturePanelManager();

    // 8. Packet Simulator
    this.simulator = new PacketSimulator(this.corridors, {
      onLogAdded: (entry) => this.hud.appendLog(entry),
      onStepActive: (nodeId, color) => this.highlightBuildingNode(nodeId, color),
      onStatusChange: (statusText, isSpinner) => this.hud.updateStatus(statusText, isSpinner)
    });

    // 9. HUD Overlay
    this.hud = new HUDManager(
      this.simulator,
      (preset) => this.setCameraPreset(preset),
      () => this.archPanel.openPanel(),
      (theme) => this.cityBuilder.setEnvironmentTheme(theme)
    );

    this.bindEvents();
    this.animate();
  }

  // Camera Presets
  private setCameraPreset(preset: 'overview' | 'focus' | 'free') {
    if (preset === 'overview') {
      gsap.to(this.camera.position, { x: 0, y: 80, z: 120, duration: 1.5, ease: 'power2.inOut' });
      gsap.to(this.controls.target, { x: 0, y: 10, z: 0, duration: 1.5, ease: 'power2.inOut' });
    } else if (preset === 'focus') {
      const node = BUILDING_NODES['bank'];
      gsap.to(this.camera.position, { x: node.pos.x + 40, y: node.size.height + 30, z: node.pos.z + 55, duration: 1.5, ease: 'power2.inOut' });
      gsap.to(this.controls.target, { x: node.pos.x, y: node.size.height + 6, z: node.pos.z, duration: 1.5, ease: 'power2.inOut' });
    }
  }

  // Highlight Building on Simulation Step & Fly Camera
  private highlightBuildingNode(nodeId: string, _colorHex: string) {
    const node = BUILDING_NODES[nodeId];
    if (!node) return;

    // Light flash
    const pLight = this.cityBuilder.buildingLights.get(nodeId);
    if (pLight) {
      pLight.intensity = 8.0;
      setTimeout(() => { pLight.intensity = 2.5; }, 800);
    }

    // Smooth GTA camera pan to active building, framed to see the text billboard
    gsap.to(this.camera.position, {
      x: node.pos.x + 45,
      y: node.size.height + 25,
      z: node.pos.z + 60,
      duration: 1.2,
      ease: 'power2.out'
    });
    gsap.to(this.controls.target, {
      x: node.pos.x,
      y: node.size.height + 8, // Focus near the top text
      z: node.pos.z,
      duration: 1.2,
      ease: 'power2.out'
    });
  }

  private bindEvents() {
    window.addEventListener('resize', () => this.onWindowResize());
    this.canvas.addEventListener('click', (e) => this.onCanvasClick(e));
    this.canvas.addEventListener('mousemove', (e) => this.onCanvasMouseMove(e));
  }

  // Mouse Hover for Cursor Cursor Effect
  private onCanvasMouseMove(event: MouseEvent) {
    if (this.archPanel.isOpen) return;

    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const meshes: THREE.Object3D[] = [];
    this.cityBuilder.landmarkMeshes.forEach((group) => {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) meshes.push(child);
      });
    });

    const intersects = this.raycaster.intersectObjects(meshes, false);
    if (intersects.length > 0) {
      let curr: THREE.Object3D | null = intersects[0].object;
      while (curr && !curr.userData.nodeId) {
        curr = curr.parent;
      }
      if (curr && curr.userData.nodeId) {
        this.canvas.style.cursor = 'pointer';
        const targetId = curr.userData.nodeId as string;
        if (this.hoveredNodeId !== targetId) {
          if (this.hoveredNodeId) {
            const oldLight = this.cityBuilder.buildingLights.get(this.hoveredNodeId);
            if (oldLight) oldLight.intensity = 2.5;
          }
          this.hoveredNodeId = targetId;
          const newLight = this.cityBuilder.buildingLights.get(targetId);
          if (newLight) newLight.intensity = 4.5;
        }
        return;
      }
    }

    if (this.hoveredNodeId) {
      const oldLight = this.cityBuilder.buildingLights.get(this.hoveredNodeId);
      if (oldLight) oldLight.intensity = 2.5;
    }
    this.canvas.style.cursor = 'default';
    this.hoveredNodeId = null;
  }

  // Raycasting for Building Clicks
  private onCanvasClick(event: MouseEvent) {
    if (this.archPanel.isOpen) return;

    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const meshes: THREE.Object3D[] = [];
    this.cityBuilder.landmarkMeshes.forEach((group) => {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) meshes.push(child);
      });
    });

    const intersects = this.raycaster.intersectObjects(meshes, false);
    if (intersects.length > 0) {
      let curr: THREE.Object3D | null = intersects[0].object;
      while (curr && !curr.userData.nodeId) {
        curr = curr.parent;
      }

      if (curr && curr.userData.nodeId) {
        const nodeId = curr.userData.nodeId;
        const node = BUILDING_NODES[nodeId];
        if (node) {
          this.cardManager.showCard(node, () => {
            this.highlightBuildingNode(nodeId, node.color);
          });
        }
      }
    }
  }

  private onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.postProcessing.resize(window.innerWidth, window.innerHeight);
  }

  // Render Loop
  private animate() {
    requestAnimationFrame(() => this.animate());

    const delta = this.clock.getDelta();

    this.controls.update();
    this.cityBuilder.update(delta, this.camera);
    this.corridors.update(delta);

    this.postProcessing.render();
  }
}

new App();
