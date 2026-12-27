import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Flush closed lid (zero gap at scroll=0) rotating smoothly around rear hinge axis
const LID_CLOSED_ROT_X = 1.572;
const LID_OPEN_ROT_X = -0.349;
const LID_CLOSED_POS_Y = 0.0218;
const LID_OPEN_POS_Y = 0.019;

// Slightly higher initial camera framing laptop, desk, lamp, and wall shelf
const CAM_START_POS = new THREE.Vector3(0.0, 0.205, 0.465);
const CAM_START_TARGET = new THREE.Vector3(0.0, 0.065, -0.04);

const CAM_OPEN_POS = new THREE.Vector3(0.0, 0.205, 0.35);
const CAM_OPEN_TARGET = new THREE.Vector3(0.0, 0.118, -0.01);

export function initLaptop3D(lenis = null) {
    const container = document.getElementById('laptop-3d-canvas');
    if (!container) return;

    const scrollStage = document.getElementById('scroll-stage');
    const stickyGate = document.getElementById('laptop-gate');
    const heroInner = document.getElementById('hero-scale-target');
    const scrollHint = document.getElementById('scroll-hint-text');
    const scrollBar = document.getElementById('scroll-progress-bar');
    const returnToLaptopBtn = document.getElementById('btn-return-laptop');

    const errorBox = document.getElementById('laptop-3d-error');
    const retryBtn = document.getElementById('laptop-3d-retry');

    const isMobile = window.matchMedia('(max-width: 768px)').matches;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
        });
    } catch {
        showError();
        return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();

    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.045).texture;
    scene.environmentIntensity = 0.22;

    const getResponsiveFov = (aspect) => (aspect < 0.85 ? 52 : aspect < 1.15 ? 44 : 38);
    const initAspect = container.clientWidth / Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(
        getResponsiveFov(initAspect),
        initAspect,
        0.005,
        20
    );
    camera.position.copy(CAM_START_POS);
    camera.lookAt(CAM_START_TARGET);

    // 1. Key Light: Desk lamp (warm 3200K, decay 2, soft shadows cast away from lamp)
    const shadowSize = isMobile ? 1024 : 2048;
    const deskLampKeyLight = new THREE.PointLight(0xffb970, 0.72, 2.4, 2);
    deskLampKeyLight.position.set(0.205, 0.188, -0.095);
    deskLampKeyLight.castShadow = true;
    deskLampKeyLight.shadow.mapSize.set(shadowSize, shadowSize);
    deskLampKeyLight.shadow.camera.near = 0.05;
    deskLampKeyLight.shadow.camera.far = 2.4;
    deskLampKeyLight.shadow.bias = -0.0001;
    deskLampKeyLight.shadow.normalBias = 0.02;
    scene.add(deskLampKeyLight);

    // 2. Fill Light: Soft dim neutral from front-left (~25% of key)
    const fillLight = new THREE.DirectionalLight(0xf4f1ec, 0.26);
    fillLight.position.set(-0.78, 0.72, 0.75);
    scene.add(fillLight);

    // 3. Rim Light: Very soft cool light from back-left
    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.18);
    rimLight.position.set(-0.65, 0.55, -0.78);
    scene.add(rimLight);

    // 4. Ambient / Hemisphere: Low warm-neutral fill so shadows never go pitch black
    const hemiLight = new THREE.HemisphereLight(0xe8dfd5, 0x2b2119, 0.28);
    scene.add(hemiLight);

    // Dynamic screen-to-keyboard light (only active when laptop opens)
    const screenKeyboardLight = new THREE.PointLight(0xf8fafc, 0.0, 0.45, 2);
    screenKeyboardLight.position.set(0.0, 0.105, -0.02);
    scene.add(screenKeyboardLight);

    const loadingManager = new THREE.LoadingManager();

    const rgbeLoader = new RGBELoader(loadingManager);
    rgbeLoader.load('/hdri/studio_office_1k.hdr', (hdrTex) => {
        hdrTex.mapping = THREE.EquirectangularReflectionMapping;
        const envMap = pmremGenerator.fromEquirectangular(hdrTex).texture;
        scene.environment = envMap;
        scene.environmentIntensity = 0.22;
        hdrTex.dispose();
    });

    function createContactAOTexture(isRect = false) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 256, 256);

        const grad = isRect
            ? g.createRadialGradient(128, 128, 36, 128, 128, 122)
            : g.createRadialGradient(128, 128, 16, 128, 128, 118);
        grad.addColorStop(0, isRect ? 'rgba(4, 3, 2, 0.86)' : 'rgba(4, 3, 2, 0.78)');
        grad.addColorStop(0.58, isRect ? 'rgba(4, 3, 2, 0.42)' : 'rgba(4, 3, 2, 0.32)');
        grad.addColorStop(1, 'rgba(4, 3, 2, 0.0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(c);
    }

    function createRadialGlowTexture(rgb) {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const g = c.getContext('2d');
        const grad = g.createRadialGradient(64, 64, 2, 64, 64, 60);
        grad.addColorStop(0, `rgba(${rgb}, 0.85)`);
        grad.addColorStop(0.35, `rgba(${rgb}, 0.25)`);
        grad.addColorStop(1, `rgba(${rgb}, 0.0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    }

    function createStitchedFabricMaps() {
        const w = 1024;
        const h = 608;
        const colorCanvas = document.createElement('canvas');
        colorCanvas.width = w;
        colorCanvas.height = h;
        const cg = colorCanvas.getContext('2d');

        const bumpCanvas = document.createElement('canvas');
        bumpCanvas.width = w;
        bumpCanvas.height = h;
        const bg = bumpCanvas.getContext('2d');

        cg.fillStyle = '#35322f';
        cg.fillRect(0, 0, w, h);
        bg.fillStyle = '#808080';
        bg.fillRect(0, 0, w, h);

        for (let y = 0; y < h; y += 3) {
            for (let x = 0; x < w; x += 3) {
                const weave = ((x + y) % 6 === 0 ? 3 : -3) + (Math.random() - 0.5) * 3;
                cg.fillStyle = `rgb(${(53 + weave) | 0},${(50 + weave) | 0},${(47 + weave) | 0})`;
                cg.fillRect(x, y, 3, 3);
                const bv = Math.min(255, Math.max(0, 128 + weave * 4));
                bg.fillStyle = `rgb(${bv | 0},${bv | 0},${bv | 0})`;
                bg.fillRect(x, y, 3, 3);
            }
        }

        // Thin, subtle perimeter stitching
        const pad = 22;
        cg.strokeStyle = 'rgba(165, 160, 152, 0.18)';
        cg.lineWidth = 1.6;
        cg.setLineDash([7, 5]);
        cg.beginPath();
        cg.roundRect(pad, pad, w - pad * 2, h - pad * 2, 24);
        cg.stroke();

        bg.strokeStyle = '#b8b8b8';
        bg.lineWidth = 2;
        bg.setLineDash([7, 5]);
        bg.beginPath();
        bg.roundRect(pad, pad, w - pad * 2, h - pad * 2, 24);
        bg.stroke();

        const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
        const map = new THREE.CanvasTexture(colorCanvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = maxAniso;

        const bumpMap = new THREE.CanvasTexture(bumpCanvas);
        bumpMap.colorSpace = THREE.NoColorSpace;
        bumpMap.anisotropy = maxAniso;

        return { map, bumpMap };
    }

    function createMicroNoiseBumpMap() {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const g = c.getContext('2d');
        const img = g.createImageData(256, 256);
        for (let i = 0; i < img.data.length; i += 4) {
            const v = 120 + ((Math.random() * 16) | 0);
            img.data[i] = v;
            img.data[i + 1] = v;
            img.data[i + 2] = v;
            img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.NoColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(6, 6);
        return tex;
    }

    const laptopMicroBump = createMicroNoiseBumpMap();

    // Real 3D PBR Limewash Plaster Wall (#8A7A6B + 2K Normal Map, receives real shadows) + Neutral Walnut Desk
    function createOfficeDeskEnvironment() {
        const officeGroup = new THREE.Group();
        const texLoader = new THREE.TextureLoader(loadingManager);
        const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());

        // 1. Limewash Plaster Back Wall (#9C7A58, normalScale 0.5, linear normal map)
        const plasterDiff = texLoader.load('/textures/wall/plaster_diff_2k.jpg');
        plasterDiff.colorSpace = THREE.SRGBColorSpace;
        plasterDiff.wrapS = THREE.RepeatWrapping;
        plasterDiff.wrapT = THREE.RepeatWrapping;
        plasterDiff.repeat.set(2.2, 1.4);
        plasterDiff.anisotropy = maxAniso;

        const plasterNor = texLoader.load('/textures/wall/plaster_nor_2k.jpg');
        plasterNor.colorSpace = THREE.NoColorSpace;
        plasterNor.wrapS = THREE.RepeatWrapping;
        plasterNor.wrapT = THREE.RepeatWrapping;
        plasterNor.repeat.set(2.2, 1.4);
        plasterNor.anisotropy = maxAniso;

        const wallMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(4.2, 2.4),
            new THREE.MeshStandardMaterial({
                color: 0x9c7a58,
                map: plasterDiff,
                normalMap: plasterNor,
                normalScale: new THREE.Vector2(0.5, 0.5),
                roughness: 0.9,
                metalness: 0.0,
                envMapIntensity: 0.25,
            })
        );
        wallMesh.position.set(0, 0.55, -0.495);
        wallMesh.receiveShadow = true;
        wallMesh.renderOrder = 0;
        officeGroup.add(wallMesh);

        // 2. Neutral Walnut Desk (#4A3022, roughness 0.65, max anisotropy, linear normal/roughness)
        const woodDiff = texLoader.load('/textures/oak/oak_diff_2k.jpg');
        woodDiff.colorSpace = THREE.SRGBColorSpace;
        woodDiff.wrapS = THREE.RepeatWrapping;
        woodDiff.wrapT = THREE.RepeatWrapping;
        woodDiff.repeat.set(2.0, 1.05);
        woodDiff.anisotropy = maxAniso;

        const woodNor = texLoader.load('/textures/oak/oak_nor_2k.jpg');
        woodNor.colorSpace = THREE.NoColorSpace;
        woodNor.wrapS = THREE.RepeatWrapping;
        woodNor.wrapT = THREE.RepeatWrapping;
        woodNor.repeat.set(2.0, 1.05);
        woodNor.anisotropy = maxAniso;

        const woodRough = texLoader.load('/textures/oak/oak_rough_2k.jpg');
        woodRough.colorSpace = THREE.NoColorSpace;
        woodRough.wrapS = THREE.RepeatWrapping;
        woodRough.wrapT = THREE.RepeatWrapping;
        woodRough.repeat.set(2.0, 1.05);
        woodRough.anisotropy = maxAniso;

        const dw = 2.0;
        const dd = 1.05;
        const dr = 0.028;
        const deskShape = new THREE.Shape();
        deskShape.moveTo(-dw / 2 + dr, -dd / 2);
        deskShape.lineTo(dw / 2 - dr, -dd / 2);
        deskShape.quadraticCurveTo(dw / 2, -dd / 2, dw / 2, -dd / 2 + dr);
        deskShape.lineTo(dw / 2, dd / 2 - dr);
        deskShape.quadraticCurveTo(dw / 2, dd / 2, dw / 2 - dr, dd / 2);
        deskShape.lineTo(-dw / 2 + dr, dd / 2);
        deskShape.quadraticCurveTo(-dw / 2, dd / 2, -dw / 2, dd / 2 - dr);
        deskShape.lineTo(-dw / 2, -dd / 2 + dr);
        deskShape.quadraticCurveTo(-dw / 2, -dd / 2, -dw / 2 + dr, -dd / 2);

        const deskGeo = new THREE.ExtrudeGeometry(deskShape, {
            depth: 0.036,
            bevelEnabled: true,
            bevelThickness: 0.004,
            bevelSize: 0.004,
            bevelSegments: 5,
            curveSegments: 12,
        });
        deskGeo.rotateX(Math.PI / 2);

        const dPos = deskGeo.attributes.position;
        const dUvs = new Float32Array(dPos.count * 2);
        for (let i = 0; i < dPos.count; i++) {
            dUvs[i * 2] = (dPos.getX(i) + dw / 2) / dw;
            dUvs[i * 2 + 1] = (dPos.getZ(i) + dd / 2) / dd;
        }
        deskGeo.setAttribute('uv', new THREE.BufferAttribute(dUvs, 2));

        const deskMat = new THREE.MeshStandardMaterial({
            color: 0x4a3022,
            map: woodDiff,
            normalMap: woodNor,
            normalScale: new THREE.Vector2(0.18, 0.18),
            roughnessMap: woodRough,
            roughness: 0.65,
            metalness: 0.0,
            envMapIntensity: 0.14,
        });
        const deskMesh = new THREE.Mesh(deskGeo, deskMat);
        deskMesh.position.set(0, -0.004, -0.05);
        deskMesh.receiveShadow = true;
        deskMesh.renderOrder = 1;
        officeGroup.add(deskMesh);

        // 3. Stitched Fabric Deskmat
        const mw = 0.56;
        const md = 0.33;
        const mr = 0.014;
        const matShape = new THREE.Shape();
        matShape.moveTo(-mw / 2 + mr, -md / 2);
        matShape.lineTo(mw / 2 - mr, -md / 2);
        matShape.quadraticCurveTo(mw / 2, -md / 2, mw / 2, -md / 2 + mr);
        matShape.lineTo(mw / 2, md / 2 - mr);
        matShape.quadraticCurveTo(mw / 2, md / 2, mw / 2 - mr, md / 2);
        matShape.lineTo(-mw / 2 + mr, md / 2);
        matShape.quadraticCurveTo(-mw / 2, md / 2, -mw / 2, md / 2 - mr);
        matShape.lineTo(-mw / 2, -md / 2 + mr);
        matShape.quadraticCurveTo(-mw / 2, -md / 2, -mw / 2 + mr, -md / 2);

        const deskMatGeo = new THREE.ExtrudeGeometry(matShape, {
            depth: 0.0022,
            bevelEnabled: true,
            bevelThickness: 0.0008,
            bevelSize: 0.0008,
            bevelSegments: 3,
        });
        deskMatGeo.rotateX(Math.PI / 2);

        const mPos = deskMatGeo.attributes.position;
        const mUvs = new Float32Array(mPos.count * 2);
        for (let i = 0; i < mPos.count; i++) {
            mUvs[i * 2] = (mPos.getX(i) + mw / 2) / mw;
            mUvs[i * 2 + 1] = (mPos.getZ(i) + md / 2) / md;
        }
        deskMatGeo.setAttribute('uv', new THREE.BufferAttribute(mUvs, 2));

        const { map: fabricMap, bumpMap: fabricBump } = createStitchedFabricMaps();
        const deskMatMesh = new THREE.Mesh(
            deskMatGeo,
            new THREE.MeshStandardMaterial({
                map: fabricMap,
                bumpMap: fabricBump,
                bumpScale: 0.0008,
                roughness: 0.96,
                metalness: 0.0,
                envMapIntensity: 0.22,
            })
        );
        deskMatMesh.position.set(0.025, 0.0022, 0.0);
        deskMatMesh.castShadow = true;
        deskMatMesh.receiveShadow = true;
        deskMatMesh.renderOrder = 1;
        officeGroup.add(deskMatMesh);

        // Contact AO shadows at all object touch points
        const roundAO = createContactAOTexture(false);
        const rectAO = createContactAOTexture(true);
        const addAO = (x, z, w, d, tex, y) => {
            const ao = new THREE.Mesh(
                new THREE.PlaneGeometry(w, d),
                new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
            );
            ao.rotation.x = -Math.PI / 2;
            ao.position.set(x, y, z);
            ao.renderOrder = 1;
            officeGroup.add(ao);
        };

        addAO(0.0, 0.0, 0.41, 0.30, rectAO, 0.0032);       // Under laptop
        addAO(-0.30, -0.055, 0.11, 0.11, roundAO, 0.0006); // Under mug
        addAO(-0.315, 0.085, 0.17, 0.22, rectAO, 0.0006);  // Under notebook
        addAO(-0.23, -0.165, 0.10, 0.10, roundAO, 0.0006); // Under succulent pot
        addAO(0.24, 0.055, 0.09, 0.13, roundAO, 0.0032);   // Under mouse
        addAO(0.275, -0.165, 0.14, 0.14, roundAO, 0.0006); // Under desk lamp base

        return officeGroup;
    }

    scene.add(createOfficeDeskEnvironment());

    // Faint rising mug steam + faint dust motes in desk lamp cone
    const steamWisps = [];
    const steamTex = createRadialGlowTexture('235, 228, 220');
    for (let i = 0; i < 4; i++) {
        const s = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: steamTex,
                transparent: true,
                opacity: 0.04,
                depthWrite: false,
            })
        );
        s.userData = {
            phase: i * 0.25,
            baseX: -0.30 + (i - 1.5) * 0.005,
            baseZ: -0.055 + ((i % 2) - 0.5) * 0.006,
        };
        s.renderOrder = 3;
        scene.add(s);
        steamWisps.push(s);
    }

    const dustMotes = [];
    const dustTex = createRadialGlowTexture('255, 222, 185');
    const dustCount = isMobile ? 10 : 18;
    for (let i = 0; i < dustCount; i++) {
        const d = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: dustTex,
                blending: THREE.AdditiveBlending,
                transparent: true,
                opacity: 0.10,
                depthWrite: false,
            })
        );
        d.scale.setScalar(0.0038 + Math.random() * 0.0035);
        d.userData = {
            baseX: 0.10 + Math.random() * 0.24,
            baseY: 0.04 + Math.random() * 0.18,
            baseZ: -0.18 + Math.random() * 0.18,
            speed: 0.25 + Math.random() * 0.35,
            phase: Math.random() * Math.PI * 2,
        };
        d.renderOrder = 3;
        scene.add(d);
        dustMotes.push(d);
    }

    let lidPivot = null;
    let screenMeshRef = null;
    let screenGlassMat = null;

    const laptopRig = new THREE.Group();
    scene.add(laptopRig);

    const propsRig = new THREE.Group();
    scene.add(propsRig);

    function showError() {
        if (errorBox) errorBox.classList.remove('hidden');
    }

    function createRoundedChassisBase() {
        const w = 0.349;
        const d = 0.245;
        const r = 0.011;
        const hw = w / 2;
        const hd = d / 2;

        const shape = new THREE.Shape();
        shape.moveTo(-hw + r, -hd);
        shape.lineTo(hw - r, -hd);
        shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
        shape.lineTo(hw, hd - r);
        shape.quadraticCurveTo(hw, hd, hw - r, hd);
        shape.lineTo(-hw + r, hd);
        shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
        shape.lineTo(-hw, -hd + r);
        shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

        const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.0132,
            bevelEnabled: true,
            bevelThickness: 0.0018,
            bevelSize: 0.0018,
            bevelSegments: 4,
            curveSegments: 12,
        });
        extrudeGeo.rotateX(Math.PI / 2);

        const baseMat = new THREE.MeshStandardMaterial({
            color: 0x2b2d31,
            roughness: 0.55,
            metalness: 0.35,
            bumpMap: laptopMicroBump,
            bumpScale: 0.00018,
            envMapIntensity: 0.20,
        });

        const baseMesh = new THREE.Mesh(extrudeGeo, baseMat);
        baseMesh.position.set(0, 0.0168, 0);
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        baseMesh.renderOrder = 1;
        return baseMesh;
    }

    function loadAssets() {
        if (errorBox) errorBox.classList.add('hidden');

        const gltfLoader = new GLTFLoader(loadingManager);
        const ledGlowTex = createRadialGlowTexture('56, 189, 248');
        const bulbGlowTex = createRadialGlowTexture('255, 200, 130');

        gltfLoader.load(
            '/models/laptop.glb',
            (gltf) => {
                const root = gltf.scene;

                root.traverse((child) => {
                    if (
                        child.name === 'Studio_Floor' ||
                        child.name.startsWith('Transparent_') ||
                        child.name === 'Touchpad_ClickLine'
                    ) {
                        child.visible = false;
                        return;
                    }

                    if (child.name === 'Screen_Hinge_Pivot') {
                        lidPivot = child;
                        lidPivot.rotation.x = LID_CLOSED_ROT_X;
                        lidPivot.position.y = LID_CLOSED_POS_Y;
                    }

                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                        child.renderOrder = 1;

                        if (child.name === 'Screen_Display_Replaceable' || (child.material && child.material.name === 'Screen_Blank_Replaceable')) {
                            screenMeshRef = child;
                            child.material = new THREE.ShaderMaterial({
                                vertexShader: `
                                    void main() {
                                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                                    }
                                `,
                                fragmentShader: `
                                    void main() {
                                        gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
                                    }
                                `,
                                blending: THREE.NoBlending,
                                depthTest: true,
                                depthWrite: true,
                                side: THREE.DoubleSide,
                            });
                            child.castShadow = false;
                            child.receiveShadow = false;
                            child.renderOrder = 2;

                            screenGlassMat = new THREE.MeshPhysicalMaterial({
                                color: 0xffffff,
                                transparent: true,
                                opacity: 0.07,
                                roughness: 0.09,
                                metalness: 0.02,
                                clearcoat: 0.8,
                                clearcoatRoughness: 0.09,
                                envMapIntensity: 0.7,
                                depthWrite: false,
                                side: THREE.DoubleSide,
                            });
                            const glassOverlay = new THREE.Mesh(child.geometry, screenGlassMat);
                            glassOverlay.position.copy(child.position);
                            glassOverlay.rotation.copy(child.rotation);
                            glassOverlay.scale.copy(child.scale);
                            glassOverlay.translateY(0.0003);
                            glassOverlay.renderOrder = 3;
                            if (child.parent) child.parent.add(glassOverlay);
                        } else if (child.material) {
                            const mats = Array.isArray(child.material) ? child.material : [child.material];
                            mats.forEach((mat) => {
                                const mName = mat.name || '';
                                if (mName === 'LOQ_Luna_Grey_Aluminium') {
                                    // Matte dark grey #2B2D31 with subtle fine micro-noise
                                    mat.color.setHex(0x2b2d31);
                                    mat.roughness = 0.55;
                                    mat.metalness = 0.35;
                                    mat.bumpMap = laptopMicroBump;
                                    mat.bumpScale = 0.00018;
                                    mat.envMapIntensity = 0.20;
                                    mat.needsUpdate = true;
                                } else if (mName === 'LOQ_Dark_Anodized') {
                                    mat.color.setHex(0x181c22);
                                    mat.roughness = 0.56;
                                    mat.metalness = 0.52;
                                    mat.envMapIntensity = 0.35;
                                    mat.needsUpdate = true;
                                } else if (mName === 'Touchpad_Glass') {
                                    mat.color.setHex(0x282d36);
                                    mat.roughness = 0.52;
                                    mat.metalness = 0.05;
                                    mat.envMapIntensity = 0.32;
                                    mat.needsUpdate = true;
                                } else if (mName === 'Screen_Bezel') {
                                    mat.color.setHex(0x0f1218);
                                    mat.roughness = 0.38;
                                    mat.envMapIntensity = 0.45;
                                    mat.needsUpdate = true;
                                } else if (mName === 'Keyboard_Well') {
                                    mat.color.setHex(0x0c0f14);
                                    mat.roughness = 0.9;
                                    mat.envMapIntensity = 0.2;
                                    mat.needsUpdate = true;
                                } else if (mName === 'LOQ_Keycap') {
                                    mat.color.setHex(0x1b1f26);
                                    mat.roughness = 0.74;
                                    mat.metalness = 0.04;
                                    mat.envMapIntensity = 0.38;
                                    mat.needsUpdate = true;
                                } else if (mName === 'Key_Legend_White') {
                                    mat.emissive.setHex(0xcbe8ff);
                                    mat.emissiveIntensity = 0.4;
                                    mat.needsUpdate = true;
                                } else if (mName === 'LOQ_Cyan_Accent') {
                                    mat.emissive.setHex(0x38bdf8);
                                    mat.emissiveIntensity = 1.35;
                                    mat.needsUpdate = true;
                                } else if (mName === 'Rubber_Foot') {
                                    mat.color.setHex(0x0e1014);
                                    mat.roughness = 0.94;
                                    mat.metalness = 0.0;
                                    mat.needsUpdate = true;
                                }
                            });
                        }
                    }
                });

                const frontLedGlow = new THREE.Sprite(
                    new THREE.SpriteMaterial({
                        map: ledGlowTex,
                        blending: THREE.AdditiveBlending,
                        transparent: true,
                        opacity: 0.14,
                        depthWrite: false,
                    })
                );
                frontLedGlow.position.set(0, 0.009, 0.128);
                frontLedGlow.scale.set(0.08, 0.015, 1);
                frontLedGlow.renderOrder = 3;

                laptopRig.clear();
                laptopRig.add(root);
                laptopRig.add(createRoundedChassisBase());
                laptopRig.add(frontLedGlow);
            },
            undefined,
            () => showError()
        );

        gltfLoader.load('/models/office_props.glb', (gltf) => {
            const propsRoot = gltf.scene;
            propsRoot.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                    child.renderOrder = 1;

                    if (child.material) {
                        const mats = Array.isArray(child.material) ? child.material : [child.material];
                        mats.forEach((mat) => {
                            const mn = mat.name || '';
                            if (mn === 'Prop_Mouse_Matte') {
                                mat.color.setHex(0x2b2d31);
                                mat.roughness = 0.60;
                                mat.metalness = 0.05;
                                mat.envMapIntensity = 0.18;
                                mat.needsUpdate = true;
                            } else if (mn === 'Prop_Ceramic_White') {
                                mat.color.setHex(0xd8d2c8);
                                mat.roughness = 0.35;
                                mat.envMapIntensity = 0.22;
                                mat.needsUpdate = true;
                            } else if (mn === 'Prop_Pot_Stoneware') {
                                mat.color.setHex(0xd8d2c8);
                                mat.roughness = 0.75;
                                mat.envMapIntensity = 0.18;
                                mat.needsUpdate = true;
                            } else if (mn === 'Prop_Notebook_Pages' || mn.startsWith('Prop_Book_')) {
                                mat.roughness = 0.90;
                                mat.envMapIntensity = 0.15;
                                mat.needsUpdate = true;
                            }
                        });
                    }
                }
            });

            // Subtle warm bloom halo ONLY around the desk lamp bulb
            const bulbGlow = new THREE.Sprite(
                new THREE.SpriteMaterial({
                    map: bulbGlowTex,
                    blending: THREE.AdditiveBlending,
                    transparent: true,
                    opacity: 0.18,
                    depthWrite: false,
                })
            );
            bulbGlow.position.set(0.202, 0.190, -0.095);
            bulbGlow.scale.set(0.08, 0.08, 1);
            bulbGlow.renderOrder = 3;

            propsRig.clear();
            propsRig.add(propsRoot);
            propsRig.add(bulbGlow);
        });
    }

    loadAssets();
    if (retryBtn) retryBtn.addEventListener('click', loadAssets);

    let targetScrollProgress = 0;
    let smoothProgress = 0;

    function updateScrollTarget() {
        if (!scrollStage) return;
        const maxScroll = Math.max(scrollStage.offsetHeight - window.innerHeight, 1);
        targetScrollProgress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    }

    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    updateScrollTarget();

    if (returnToLaptopBtn) {
        returnToLaptopBtn.addEventListener('click', () => {
            if (lenis) {
                lenis.scrollTo(0, { duration: 1.6 });
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    }

    const resizeObserver = new ResizeObserver(() => {
        if (!container.clientWidth || !container.clientHeight) return;
        const aspect = container.clientWidth / container.clientHeight;
        camera.fov = getResponsiveFov(aspect);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
        updateScrollTarget();
    });
    resizeObserver.observe(container);

    const screenWorldPos = new THREE.Vector3();
    const enterTargetPos = new THREE.Vector3();
    const currentLookAt = new THREE.Vector3();
    const midCamPos = new THREE.Vector3();
    const midTargetPos = new THREE.Vector3();
    const projCenter = new THREE.Vector3();
    const projLeft = new THREE.Vector3();
    const projRight = new THREE.Vector3();
    const viewTop = new THREE.Vector3();
    const viewBottom = new THREE.Vector3();
    const clock = new THREE.Clock();

    function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function smootherstep(t) {
        const x = Math.min(Math.max(t, 0), 1);
        return x * x * x * (x * (x * 6 - 15) + 10);
    }

    let lastTime = performance.now();

    function animate() {
        requestAnimationFrame(animate);
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const elapsed = clock.getElapsedTime();

        // Frame-rate independent buttery damping
        const damp = 1 - Math.exp(-8.5 * dt);
        smoothProgress += (targetScrollProgress - smoothProgress) * damp;

        if (scrollBar) {
            scrollBar.style.width = `${Math.round(smoothProgress * 100)}%`;
        }

        // Smooth lid opening (0.00 -> 0.50)
        const lidT = smootherstep(smoothProgress / 0.50);
        if (lidPivot) {
            lidPivot.rotation.x = THREE.MathUtils.lerp(LID_CLOSED_ROT_X, LID_OPEN_ROT_X, lidT);
            lidPivot.position.y = THREE.MathUtils.lerp(LID_CLOSED_POS_Y, LID_OPEN_POS_Y, lidT);
        }

        screenKeyboardLight.intensity = 0.48 * lidT;

        steamWisps.forEach((s) => {
            const t = (elapsed * 0.16 + s.userData.phase) % 1;
            s.position.set(
                s.userData.baseX + Math.sin(elapsed * 0.9 + s.userData.phase * 6) * 0.008,
                0.080 + t * 0.095,
                s.userData.baseZ + Math.cos(elapsed * 0.7 + s.userData.phase * 5) * 0.006
            );
            const scale = 0.032 + t * 0.055;
            s.scale.set(scale, scale * 1.25, 1);
            s.material.opacity = Math.sin(t * Math.PI) * 0.055;
        });

        dustMotes.forEach((d) => {
            const u = d.userData;
            d.position.set(
                u.baseX + Math.sin(elapsed * u.speed + u.phase) * 0.014,
                u.baseY + Math.cos(elapsed * u.speed * 0.8 + u.phase) * 0.011,
                u.baseZ + Math.sin(elapsed * u.speed * 0.6 + u.phase) * 0.014
            );
        });

        if (scrollHint) {
            scrollHint.textContent =
                smoothProgress < 0.45
                    ? 'Scroll ke bawah untuk membuka laptop'
                    : 'Terus scroll untuk masuk ke website';
        }

        // Continuous overlapping camera motion (NO sharp velocity kink at 0.45)
        if (screenMeshRef) {
            screenMeshRef.getWorldPosition(screenWorldPos);
        } else {
            screenWorldPos.set(0, 0.125, -0.01);
        }
        enterTargetPos.set(screenWorldPos.x, screenWorldPos.y, screenWorldPos.z + 0.014);

        const riseT = smootherstep(smoothProgress / 0.52);
        const flyT = smootherstep((smoothProgress - 0.34) / 0.62);

        midCamPos.lerpVectors(CAM_START_POS, CAM_OPEN_POS, riseT);
        midTargetPos.lerpVectors(CAM_START_TARGET, CAM_OPEN_TARGET, riseT);

        camera.position.lerpVectors(midCamPos, enterTargetPos, flyT);
        currentLookAt.lerpVectors(midTargetPos, screenWorldPos, flyT);

        if (screenGlassMat) {
            const glassFade = 1 - smootherstep((smoothProgress - 0.62) / 0.28);
            screenGlassMat.opacity = 0.07 * glassFade;
        }

        // Soft gradual fade-out of the 3D overlay (0.86 -> 0.96) instead of a hard snap
        if (stickyGate) {
            const fadeOut = smootherstep((smoothProgress - 0.86) / 0.10);
            stickyGate.style.opacity = String(1 - fadeOut);
            stickyGate.style.pointerEvents = fadeOut > 0.85 ? 'none' : 'auto';
        }

        if (returnToLaptopBtn) {
            const showReturn = smoothProgress >= 0.90;
            returnToLaptopBtn.classList.toggle('opacity-0', !showReturn);
            returnToLaptopBtn.classList.toggle('pointer-events-none', !showReturn);
        }

        if (smoothProgress < 0.96) {
            camera.lookAt(currentLookAt);
            camera.updateMatrixWorld();
            renderer.render(scene, camera);

            // Track both 2D position/scale AND 3D lid tilt angle (rotateX) in perspective
            if (heroInner && screenMeshRef) {
                screenMeshRef.updateWorldMatrix(true, false);
                projCenter.set(0, 0, 0).applyMatrix4(screenMeshRef.matrixWorld).project(camera);
                projLeft.set(-0.164, 0, 0).applyMatrix4(screenMeshRef.matrixWorld).project(camera);
                projRight.set(0.164, 0, 0).applyMatrix4(screenMeshRef.matrixWorld).project(camera);

                viewTop.set(0, 0, -0.099).applyMatrix4(screenMeshRef.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
                viewBottom.set(0, 0, 0.099).applyMatrix4(screenMeshRef.matrixWorld).applyMatrix4(camera.matrixWorldInverse);

                const dy = viewTop.y - viewBottom.y;
                const dz = viewTop.z - viewBottom.z;
                const rawTiltDeg = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.atan2(-dz, dy)), -78, 78);

                const vw = container.clientWidth || window.innerWidth;
                const vh = container.clientHeight || window.innerHeight;
                const cx = (projCenter.x * 0.5 + 0.5) * vw;
                const cy = (-projCenter.y * 0.5 + 0.5) * vh;
                const screenPxW = Math.abs(projRight.x - projLeft.x) * 0.5 * vw;
                // True un-foreshortened height of the 0.328 x 0.198 laptop screen (rotateX handles foreshortening)
                const screenPxH = screenPxW * (0.198 / 0.328);

                const rawScaleX = Math.min(Math.max(screenPxW / vw, 0.16), 1.0);
                const rawScaleY = Math.min(Math.max(screenPxH / vh, 0.14), 1.0);
                const settleT = easeInOutCubic(Math.min(Math.max((smoothProgress - 0.78) / 0.16, 0), 1));
                const scaleX = THREE.MathUtils.lerp(rawScaleX, 1.0, settleT);
                const scaleY = THREE.MathUtils.lerp(rawScaleY, 1.0, settleT);
                const tiltDeg = THREE.MathUtils.lerp(rawTiltDeg, 0, settleT);
                const ox = THREE.MathUtils.lerp(cx - vw * 0.5, 0, settleT);
                const oy = THREE.MathUtils.lerp(cy - vh * 0.5, 0, settleT);

                const openOpacity = Math.min(Math.max((smoothProgress - 0.08) / 0.12, 0), 1);
                heroInner.style.opacity = String(openOpacity);
                heroInner.style.transform = `perspective(1100px) translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0) rotateX(${tiltDeg.toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
            }
        } else if (heroInner) {
            heroInner.style.opacity = '1';
            heroInner.style.transform = 'translate3d(0px, 0px, 0) scale(1, 1)';
        }
    }

    animate();
}
