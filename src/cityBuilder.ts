import * as THREE from 'three';
import { BUILDING_NODES, type BuildingNodeData } from './buildingNodes';

export class CityBuilder {
  public scene: THREE.Scene;
  public landmarkMeshes: Map<string, THREE.Group> = new Map();
  public buildingLabels: Map<string, THREE.Group> = new Map();
  public buildingLights: Map<string, THREE.PointLight> = new Map();
  public trafficVehicles: Array<{ mesh: THREE.Group; path: THREE.Vector3[]; speed: number; progress: number }> = [];
  public droneMesh!: THREE.Group;
  
  private droneAngle: number = 0;
  private sunLight!: THREE.DirectionalLight;
  private ambientLight!: THREE.AmbientLight;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public buildCity() {
    this.createSkyAndEnvironment();
    this.createGroundAndRoads();
    this.createLandmarkBuildings();
    this.createSurroundingSkyline();
    this.createStreetProps();
    this.createNature();
    this.createTrafficVehicles();
    this.createDrone();
  }

  // 1. Sky & Environment Lighting
  private createSkyAndEnvironment() {
    this.scene.background = new THREE.Color('#1a1f24');
    this.scene.fog = new THREE.FogExp2('#1a1f24', 0.0015);

    this.sunLight = new THREE.DirectionalLight('#fff5e6', 1.8);
    this.sunLight.position.set(120, 160, 80);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 4096;
    this.sunLight.shadow.mapSize.height = 4096;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 500;
    this.sunLight.shadow.bias = -0.0005;
    const d = 180;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    const fillLight = new THREE.DirectionalLight('#a9c2db', 0.6);
    fillLight.position.set(-100, 80, -80);
    this.scene.add(fillLight);

    this.ambientLight = new THREE.AmbientLight('#2b2f33', 0.8);
    this.scene.add(this.ambientLight);

    const hemiLight = new THREE.HemisphereLight('#ffffff', '#101214', 0.5);
    this.scene.add(hemiLight);
  }

  public setEnvironmentTheme(theme: 'night' | 'sunset' | 'matrix') {
    if (theme === 'sunset') {
      this.scene.background = new THREE.Color('#3b2824');
      this.scene.fog = new THREE.FogExp2('#3b2824', 0.0015);
      this.sunLight.color.set('#ffb782');
      this.ambientLight.color.set('#2a1a15');
    } else if (theme === 'matrix') {
      this.scene.background = new THREE.Color('#0a1a12');
      this.scene.fog = new THREE.FogExp2('#0a1a12', 0.0015);
      this.sunLight.color.set('#e8fff0');
      this.ambientLight.color.set('#0a1f12');
    } else {
      this.scene.background = new THREE.Color('#1a1f24');
      this.scene.fog = new THREE.FogExp2('#1a1f24', 0.0015);
      this.sunLight.color.set('#fff5e6');
      this.ambientLight.color.set('#2b2f33');
    }
  }

  // 2. Ground Plane: Realistic Roads and Asphalt
  private createGroundAndRoads() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;
    
    // Dark asphalt base
    ctx.fillStyle = '#14161a';
    ctx.fillRect(0, 0, 1024, 1024);
    
    // Center block concrete area (leaves edges as roads)
    ctx.fillStyle = '#1e2124';
    ctx.fillRect(64, 64, 896, 896);

    // Dashed road lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.setLineDash([20, 20]);
    ctx.globalAlpha = 0.5;
    
    ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(32, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(992, 0); ctx.lineTo(992, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(1024, 32); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 992); ctx.lineTo(1024, 992); ctx.stroke();
    ctx.globalAlpha = 1.0;

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.anisotropy = 16;

    const groundGeo = new THREE.PlaneGeometry(800, 800);
    const groundMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.8,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  // Procedural Window Texture
  private generateWindowTexture(baseColor: string = '#2a2d30', windowLit: string = '#ffeeb5'): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 512, 512);

    const cols = 12;
    const rows = 24;
    const paddingX = 8;
    const paddingY = 8;
    const w = 512 / cols;
    const h = 512 / rows;

    for (let r = 1; r < rows - 1; r++) { 
      for (let c = 1; c < cols - 1; c++) {
        ctx.fillStyle = '#111';
        ctx.fillRect(c * w + paddingX/2, r * h + paddingY/2, w - paddingX, h - paddingY);
        
        const isLit = Math.random() > 0.65;
        if (isLit) {
          ctx.fillStyle = windowLit;
        } else {
          ctx.fillStyle = '#0a1014';
        }
        ctx.fillRect(c * w + paddingX, r * h + paddingY, w - paddingX*2, h - paddingY*2);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 16;
    return tex;
  }

  // 3. Realistic Architecture for Landmarks
  private createLandmarkBuildings() {
    Object.values(BUILDING_NODES).forEach((node) => {
      const group = new THREE.Group();
      group.position.copy(node.pos);

      const tintColor = new THREE.Color(node.color).lerp(new THREE.Color('#3a3e42'), 0.7).getStyle();
      
      // Elevated Sidewalk / Plaza Base
      const sidewalkGeo = new THREE.BoxGeometry(node.size.width + 6, 0.4, node.size.depth + 6);
      const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.9 });
      const sidewalkMesh = new THREE.Mesh(sidewalkGeo, sidewalkMat);
      sidewalkMesh.position.y = 0.2;
      sidewalkMesh.receiveShadow = true;
      group.add(sidewalkMesh);

      // Building Lobby Foundation
      const baseGeo = new THREE.BoxGeometry(node.size.width + 1.5, 4, node.size.depth + 1.5);
      const baseMat = new THREE.MeshStandardMaterial({ color: '#181a1c', roughness: 0.9 });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = 2.2;
      baseMesh.receiveShadow = true;
      baseMesh.castShadow = true;
      group.add(baseMesh);

      // Main Tower
      const mainGeo = new THREE.BoxGeometry(node.size.width, node.size.height, node.size.depth);
      const winTex = this.generateWindowTexture(tintColor, node.color);
      winTex.repeat.set(Math.ceil(node.size.width / 15), Math.ceil(node.size.height / 15));
      
      const mainMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.3, metalness: 0.6 });
      const mainMesh = new THREE.Mesh(mainGeo, mainMat);
      mainMesh.position.y = node.size.height / 2 + 4.2;
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      mainMesh.userData = { nodeId: node.id };
      group.add(mainMesh);

      // Roof Rim
      const roofGeo = new THREE.BoxGeometry(node.size.width + 0.5, 1, node.size.depth + 0.5);
      const roofMat = new THREE.MeshStandardMaterial({ color: '#222529', roughness: 0.9 });
      const roofMesh = new THREE.Mesh(roofGeo, roofMat);
      roofMesh.position.y = node.size.height + 4.7;
      roofMesh.castShadow = true;
      group.add(roofMesh);

      // Glowing Accent
      const accentGeo = new THREE.BoxGeometry(node.size.width * 0.8, 0.4, node.size.depth * 0.8);
      const accentMat = new THREE.MeshStandardMaterial({ color: node.color, emissive: node.color, emissiveIntensity: 1.5 });
      const accentMesh = new THREE.Mesh(accentGeo, accentMat);
      accentMesh.position.y = node.size.height + 5.2;
      group.add(accentMesh);

      // 3D Billboard
      const labelGroup = this.createBuildingLabel(node);
      labelGroup.position.set(0, node.size.height + 12, 0);
      group.add(labelGroup);
      this.buildingLabels.set(node.id, labelGroup);

      const light = new THREE.PointLight(node.color, 0.8, 40);
      light.position.set(0, node.size.height + 8, 0);
      group.add(light);
      this.buildingLights.set(node.id, light);

      this.scene.add(group);
      this.landmarkMeshes.set(node.id, group);
    });
  }

  // Professional 3D Billboards
  private createBuildingLabel(node: BuildingNodeData): THREE.Group {
    const group = new THREE.Group();
    
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#1c1f24';
    ctx.beginPath();
    ctx.roundRect(0, 0, 1024, 256, 16);
    ctx.fill();
    
    ctx.strokeStyle = '#3a4047';
    ctx.lineWidth = 8;
    ctx.stroke();

    const grad = ctx.createLinearGradient(0, 0, 400, 0);
    grad.addColorStop(0, node.color);
    grad.addColorStop(1, 'rgba(28, 31, 36, 0)');
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(0, 0, 400, 256);
    ctx.globalAlpha = 1.0;

    ctx.font = '700 84px "Inter", sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${node.icon}  ${node.name}`, 64, 120);

    ctx.font = '500 48px "Inter", sans-serif';
    ctx.fillStyle = '#A0A7B0';
    ctx.fillText(node.sub, 64, 200);

    ctx.fillStyle = node.color;
    ctx.fillRect(0, 240, 1024, 16);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    
    const plateGeo = new THREE.BoxGeometry(16, 4, 0.4);
    const plateMat = [
      new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.1 }),
      new THREE.MeshStandardMaterial({ color: '#1c1f24', roughness: 0.8 }),
    ];
    
    const mesh = new THREE.Mesh(plateGeo, plateMat);
    mesh.castShadow = true;
    group.add(mesh);

    const poleGeo = new THREE.CylinderGeometry(0.15, 0.15, 8, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1a1d21', roughness: 0.8 });
    
    const pole1 = new THREE.Mesh(poleGeo, poleMat);
    pole1.position.set(-6, -4, 0);
    pole1.castShadow = true;
    group.add(pole1);
    
    const pole2 = new THREE.Mesh(poleGeo, poleMat);
    pole2.position.set(6, -4, 0);
    pole2.castShadow = true;
    group.add(pole2);

    return group;
  }

  // 4. Surround Skyline
  private createSurroundingSkyline() {
    const bgGroup = new THREE.Group();
    const winTex1 = this.generateWindowTexture('#262a2e', '#e3dbba');
    winTex1.repeat.set(1, 4);
    const winTex2 = this.generateWindowTexture('#1d2126', '#b5d5ff');
    winTex2.repeat.set(2, 3);

    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      const radius = 100 + Math.random() * 70;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const w = 12 + Math.random() * 15;
      const h = 25 + Math.random() * 60;
      const d = 12 + Math.random() * 15;

      const geo = new THREE.BoxGeometry(w, h, d);
      
      const mat = new THREE.MeshStandardMaterial({
        map: Math.random() > 0.5 ? winTex1 : winTex2,
        roughness: 0.6,
        metalness: 0.3
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      bgGroup.add(mesh);
    }
    this.scene.add(bgGroup);
  }

  // 5. Street Props (Streetlights)
  private createStreetProps() {
    const propsGroup = new THREE.Group();
    
    // Grid positions for streetlights along the roads
    const lampPositions: THREE.Vector3[] = [];
    for (let x = -80; x <= 80; x += 40) {
      for (let z = -80; z <= 80; z += 40) {
        if (x !== 0 && z !== 0) {
          // Place lamps near intersections
          lampPositions.push(new THREE.Vector3(x + 2, 0, z + 2));
        }
      }
    }

    const poleGeo = new THREE.CylinderGeometry(0.1, 0.15, 12, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1a1c1e', roughness: 0.6, metalness: 0.8 });
    
    const headGeo = new THREE.BoxGeometry(0.4, 0.2, 1.2);
    const headMat = new THREE.MeshStandardMaterial({ color: '#1a1c1e', roughness: 0.6, metalness: 0.8 });

    lampPositions.forEach(pos => {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(pos.x, 6, pos.z);
      pole.castShadow = true;
      propsGroup.add(pole);

      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(pos.x, 12, pos.z + 0.5);
      propsGroup.add(head);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.8), new THREE.MeshStandardMaterial({ color: '#ffedd6', emissive: '#ffedd6', emissiveIntensity: 2.0 }));
      bulb.position.set(pos.x, 11.9, pos.z + 0.5);
      propsGroup.add(bulb);

      // Soft spot light hitting the road
      const spot = new THREE.SpotLight('#ffedd6', 1.5, 35, Math.PI / 6, 0.5, 1.0);
      spot.position.set(pos.x, 11.8, pos.z + 0.5);
      spot.target.position.set(pos.x, 0, pos.z + 1.5);
      propsGroup.add(spot);
      propsGroup.add(spot.target);
    });

    this.scene.add(propsGroup);
  }

  // 5.5 Nature & Green Spaces
  private createNature() {
    const natureGroup = new THREE.Group();

    // Shared Materials for Performance
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b2f2f', roughness: 0.9 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: '#2d4c1e', roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: '#3a5f25', roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: '#4c6c2a', roughness: 0.8 })
    ];

    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 3, 5);
    const leafGeo = new THREE.IcosahedronGeometry(1.5, 1); // low-poly sphere

    const createTree = (x: number, z: number) => {
      const tree = new THREE.Group();
      
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.5;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);

      // Random 1 to 3 leaf clusters
      const clusters = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < clusters; i++) {
        const mat = leafMats[Math.floor(Math.random() * leafMats.length)];
        const leaf = new THREE.Mesh(leafGeo, mat);
        
        leaf.position.y = 2.5 + Math.random() * 1.5;
        leaf.position.x = (Math.random() - 0.5) * 1.0;
        leaf.position.z = (Math.random() - 0.5) * 1.0;
        
        const scale = 0.8 + Math.random() * 0.6;
        leaf.scale.set(scale, scale, scale);
        
        leaf.castShadow = true;
        leaf.receiveShadow = true;
        tree.add(leaf);
      }

      tree.position.set(x, 0.4, z); // On top of sidewalks
      return tree;
    };

    // Distribute trees around the plazas (near buildings)
    Object.values(BUILDING_NODES).forEach((node) => {
      // Add a grassy planter on the sidewalk
      const planterGeo = new THREE.BoxGeometry(node.size.width + 4, 0.45, node.size.depth + 4);
      const planterMat = new THREE.MeshStandardMaterial({ color: '#1a2e14', roughness: 0.95 });
      const planter = new THREE.Mesh(planterGeo, planterMat);
      planter.position.set(node.pos.x, 0.22, node.pos.z);
      planter.receiveShadow = true;
      natureGroup.add(planter);

      // Plant trees on the edges of the planter
      const w = node.size.width / 2 + 1.5;
      const d = node.size.depth / 2 + 1.5;
      
      const treePositions = [
        [node.pos.x + w, node.pos.z + d], [node.pos.x - w, node.pos.z + d],
        [node.pos.x + w, node.pos.z - d], [node.pos.x - w, node.pos.z - d],
        [node.pos.x + w, node.pos.z], [node.pos.x - w, node.pos.z],
        [node.pos.x, node.pos.z + d], [node.pos.x, node.pos.z - d]
      ];

      treePositions.forEach(([tx, tz]) => {
        // 70% chance to spawn a tree at each slot
        if (Math.random() > 0.3) {
          natureGroup.add(createTree(tx, tz));
        }
      });
    });

    this.scene.add(natureGroup);
  }

  // Helper to build realistic low poly cars
  private createLowPolyCar(colorHex: string): THREE.Group {
    const car = new THREE.Group();
    
    // Main Body (Z is forward)
    const bodyGeo = new THREE.BoxGeometry(1.6, 0.6, 3.2);
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.7, roughness: 0.3 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.5;
    body.castShadow = true;
    car.add(body);

    // Cabin / Windows
    const cabinGeo = new THREE.BoxGeometry(1.4, 0.5, 1.6);
    const cabinMat = new THREE.MeshStandardMaterial({ color: '#0a0b0c', metalness: 0.9, roughness: 0.1 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.05, -0.2);
    cabin.castShadow = true;
    car.add(cabin);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.9 });
    
    const wheelPositions = [
      [-0.9, 0.35, 1.0], [0.9, 0.35, 1.0],
      [-0.9, 0.35, -1.0], [0.9, 0.35, -1.0]
    ];
    wheelPositions.forEach(pos => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(pos[0], pos[1], pos[2]);
      car.add(w);
    });

    // Headlights (Front is +Z)
    const hlGeo = new THREE.BoxGeometry(0.4, 0.2, 0.1);
    const hlMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 2.0 });
    const hl1 = new THREE.Mesh(hlGeo, hlMat);
    hl1.position.set(0.5, 0.5, 1.6);
    car.add(hl1);
    const hl2 = new THREE.Mesh(hlGeo, hlMat);
    hl2.position.set(-0.5, 0.5, 1.6);
    car.add(hl2);

    // Taillights (Back is -Z)
    const tlMat = new THREE.MeshStandardMaterial({ color: '#ff2222', emissive: '#ff0000', emissiveIntensity: 2.0 });
    const tl1 = new THREE.Mesh(hlGeo, tlMat);
    tl1.position.set(0.5, 0.5, -1.6);
    car.add(tl1);
    const tl2 = new THREE.Mesh(hlGeo, tlMat);
    tl2.position.set(-0.5, 0.5, -1.6);
    car.add(tl2);

    return car;
  }

  // 6. Realistic Traffic
  private createTrafficVehicles() {
    // Defines paths covering the roads between the blocks
    const routes = [
      [ new THREE.Vector3(45, 0, -80), new THREE.Vector3(45, 0, 80) ],
      [ new THREE.Vector3(-45, 0, 80), new THREE.Vector3(-45, 0, -80) ],
      [ new THREE.Vector3(80, 0, 30), new THREE.Vector3(-80, 0, 30) ],
      [ new THREE.Vector3(-80, 0, -30), new THREE.Vector3(80, 0, -30) ]
    ];

    const colors = ['#ffffff', '#222222', '#aa2222', '#2244aa', '#888888'];

    for (let i = 0; i < 16; i++) {
      const route = routes[i % routes.length];
      const color = colors[i % colors.length];
      
      const car = this.createLowPolyCar(color);
      this.scene.add(car);

      this.trafficVehicles.push({
        mesh: car,
        path: route,
        speed: 0.1 + Math.random() * 0.15,
        progress: Math.random() // Start at random point on the path
      });
    }
  }

  // 7. Minimalist Drone/Observer
  private createDrone() {
    this.droneMesh = new THREE.Group();

    const ringGeo = new THREE.TorusGeometry(1.5, 0.05, 16, 64);
    const ringMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.5 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    this.droneMesh.add(ring);
    
    const coreGeo = new THREE.SphereGeometry(0.4, 32, 32);
    const coreMat = new THREE.MeshStandardMaterial({ color: '#111111', metalness: 1.0, roughness: 0.0 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    this.droneMesh.add(core);

    const spot = new THREE.SpotLight('#ffffff', 1.0, 40, Math.PI / 8, 0.8);
    spot.position.set(0, 0, 0);
    spot.target.position.set(0, -20, 0);
    this.droneMesh.add(spot);
    this.droneMesh.add(spot.target);

    this.droneMesh.position.set(0, 45, 0);
    this.scene.add(this.droneMesh);
  }

  // Animation Loop Updates
  public update(delta: number, camera: THREE.Camera) {
    this.buildingLabels.forEach((label) => {
      label.quaternion.copy(camera.quaternion);
    });

    this.trafficVehicles.forEach((veh) => {
      veh.progress += (delta * veh.speed) / 10;
      if (veh.progress > 1) veh.progress = 0;

      const pCount = veh.path.length;
      const index = Math.floor(veh.progress * pCount);
      const nextIndex = (index + 1) % pCount;
      const subProgress = (veh.progress * pCount) - index;

      const p1 = veh.path[index];
      const p2 = veh.path[nextIndex];

      veh.mesh.position.lerpVectors(p1, p2, subProgress);
      
      // LookAt targets the +Z axis. Since our cars are built facing +Z, this points them correctly.
      const lookTarget = p1.clone().lerp(p2, subProgress + 0.01);
      veh.mesh.lookAt(lookTarget);
    });

    this.droneAngle += delta * 0.2;
    const droneX = Math.cos(this.droneAngle) * 45;
    const droneZ = Math.sin(this.droneAngle) * 45;
    const droneY = 42 + Math.sin(this.droneAngle * 1.5) * 3;
    this.droneMesh.position.set(droneX, droneY, droneZ);
    this.droneMesh.rotation.x = Math.sin(this.droneAngle * 2) * 0.1;
    this.droneMesh.rotation.z = Math.cos(this.droneAngle * 2) * 0.1;
  }
}
