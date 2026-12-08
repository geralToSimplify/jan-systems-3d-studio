import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Product, ProductKind } from "./types";

type Props = {
  product: Product; jawOpening: number; exploded: number; weather: "clear"|"rain"|"snow"|"fog";
  intensity: number; wind: number; sunElevation: number; cameraPreset: string;
  selectedPart: string | null; onSelectPart: (id: string | null) => void;
};

export default function Scene(props: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{ update: (p: Props) => void; dispose: () => void } | null>(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    let propsNow = props;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#9aa9b8");
    scene.fog = new THREE.FogExp2("#aab7c4", 0.012);
    const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 150);
    camera.position.set(7.5, 5.5, 8.5);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.06; controls.target.set(0, 0.8, 0);
    controls.minDistance = 4; controls.maxDistance = 22; controls.maxPolarAngle = Math.PI * 0.48;

    scene.add(new THREE.HemisphereLight("#e7f1ff", "#343b43", 2.0));
    const sun = new THREE.DirectionalLight("#fff1d7", 3.2);
    sun.position.set(6, 10, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
    scene.add(sun);
    const fill = new THREE.DirectionalLight("#9eb9d8", 1.2); fill.position.set(-7,4,-4); scene.add(fill);

    const groundMat = new THREE.MeshStandardMaterial({ color: "#4b545d", metalness: 0.72, roughness: 0.55 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200,200), groundMat);
    ground.rotation.x = -Math.PI/2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.GridHelper(40,40,"#77828c","#68737d"); grid.position.y = 0.002; (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.25; scene.add(grid);

    const bench = new THREE.Group(); scene.add(bench);
    const steel = new THREE.MeshStandardMaterial({color:"#343c45",metalness:.8,roughness:.36});
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.2,.28,5.2),steel); top.position.y=.9; top.castShadow=true; top.receiveShadow=true; bench.add(top);
    for(let x of [-3,3]) for(let z of [-2.1,2.1]) { const leg=new THREE.Mesh(new THREE.BoxGeometry(.25,1.8,.25),steel); leg.position.set(x,-.05,z); leg.castShadow=true; bench.add(leg); }

    const productRoot = new THREE.Group(); scene.add(productRoot);
    const selectable: THREE.Object3D[] = [];
    const partMap = new Map<THREE.Object3D,string>();
    const mat = (color:string, metalness=.55, roughness=.35) => new THREE.MeshStandardMaterial({color,metalness,roughness});
    const dark = mat("#20262d",.75,.28), orange = mat("#f26a21",.35,.32), silver = mat("#aeb8c2",.85,.24), black = mat("#12171d",.6,.4), steelBlue = mat("#56616d",.8,.3);
    const make = (geo:THREE.BufferGeometry, material:THREE.Material, id:string, parent=productRoot, pos:[number,number,number]=[0,0,0]) => {
      const m = new THREE.Mesh(geo,material); m.position.set(...pos); m.castShadow=true; m.receiveShadow=true; parent.add(m); selectable.push(m); partMap.set(m,id); return m;
    };
    const addBox=(parent:THREE.Group,id:string,size:[number,number,number],pos:[number,number,number],material:THREE.Material)=>make(new THREE.BoxGeometry(...size),material,id,parent,pos);
    const dynamic: Record<string,THREE.Object3D> = {};
    let screw: THREE.Group | null = null;

    function buildVise() {
      const base = new THREE.Group(); base.name="base"; productRoot.add(base); dynamic.base=base;
      addBox(base,"base",[4.8,.55,1.65],[0,1.25,0],dark);
      addBox(base,"base",[4.35,.12,1.15],[0,1.59,0],steelBlue);
      for(let x of [-1.65,-.95,-.25,.45,1.15,1.85]) addBox(base,"base",[.035,.012,1.05],[x,1.66,0],silver);
      for(let x of [-1.8,1.8]) addBox(base,"base",[.28,.2,1.72],[x,1.05,0],orange);
      const left = new THREE.Group(); productRoot.add(left); dynamic["left-jaw"]=left;
      addBox(left,"left-jaw",[.85,.75,1.55],[-1.15,1.92,0],dark);
      addBox(left,"jaw-plates",[.16,.52,1.58],[-.66,2.1,0],silver);
      addBox(left,"jaw-plates",[.11,.07,1.6],[-.66,2.39,0],orange);
      const right = new THREE.Group(); productRoot.add(right); dynamic["right-jaw"]=right;
      addBox(right,"right-jaw",[.85,.75,1.55],[1.15,1.92,0],dark);
      addBox(right,"jaw-plates",[.16,.52,1.58],[.66,2.1,0],silver);
      addBox(right,"jaw-plates",[.11,.07,1.6],[.66,2.39,0],orange);
      screw = new THREE.Group(); screw.position.set(0,1.83,0); productRoot.add(screw); dynamic["lead-screw"]=screw;
      const shaft=make(new THREE.CylinderGeometry(.13,.13,3.55,32),silver,"lead-screw",screw,[0,0,0]); shaft.rotation.z=Math.PI/2;
      for(let i=0;i<32;i++){const ring=make(new THREE.TorusGeometry(.145,.025,6,16),orange,"lead-screw",screw,[-1.65+i*.106,0,0]);ring.rotation.y=Math.PI/2;}
      const nut=make(new THREE.CylinderGeometry(.24,.24,.5,6),orange,"lead-screw",screw,[0,0,0]); nut.rotation.z=Math.PI/2;
      for(let x of [-1.8,1.8]) {
        const handle=make(new THREE.CylinderGeometry(.07,.07,.45,16),silver,"fasteners",productRoot,[x,1.95,.8]); handle.rotation.x=Math.PI/2;
      }
      for(let x of [-2,2]) for(let z of [-.55,.55]) make(new THREE.CylinderGeometry(.08,.08,.08,16),silver,"fasteners",productRoot,[x,1.59,z]);
      const logo=make(new THREE.BoxGeometry(.75,.018,.018),orange,"base",productRoot,[0,1.54,.84]);
      return {left,right,base};
    }

    function buildZeroPoint() {
      const body=new THREE.Group(); productRoot.add(body); dynamic["zp-body"]=body;
      make(new THREE.CylinderGeometry(1.05,1.05,.48,64),dark,"zp-body",body,[0,1.25,0]);
      make(new THREE.CylinderGeometry(.78,.78,.08,64),silver,"zp-ring",body,[0,1.52,0]);
      make(new THREE.CylinderGeometry(.35,.35,.42,48),orange,"zp-pull",body,[0,1.77,0]);
      make(new THREE.CylinderGeometry(.16,.16,.28,32),silver,"zp-pull",body,[0,2.08,0]);
      for(let i=0;i<6;i++){let a=i*Math.PI/3;make(new THREE.CylinderGeometry(.07,.07,.1,16),silver,"zp-body",body,[Math.cos(a)*.82,1.54,Math.sin(a)*.82]);}
    }
    function buildPallet() {
      const g=new THREE.Group(); productRoot.add(g); dynamic["pallet-plate"]=g;
      make(new THREE.BoxGeometry(3.8,.42,3.8),dark,"pallet-plate",g,[0,1.25,0]);
      for(let x=-1.5;x<=1.5;x+=.5) for(let z=-1.5;z<=1.5;z+=.5) {
        make(new THREE.CylinderGeometry(.055,.055,.04,16),orange,"pallet-plate",g,[x,1.48,z]);
      }
      for(let x of [-1.3,1.3]) for(let z of [-1.3,1.3]) make(new THREE.CylinderGeometry(.16,.16,.35,32),silver,"pallet-pins",g,[x,.94,z]);
    }
    function buildTombstone() {
      const g=new THREE.Group(); productRoot.add(g); dynamic["cube-body"]=g;
      make(new THREE.BoxGeometry(2.2,3.4,1.35),dark,"cube-body",g,[0,2.35,0]);
      for(let y of [1.1,1.8,2.5,3.2]) for(let side of [-1,1]) {
        for(let x of [-.65,0,.65]) make(new THREE.CylinderGeometry(.07,.07,.06,16),orange,"cube-grid",g,[x,y,side*.69]);
      }
    }

    if(props.product.kind==="vise") buildVise();
    else if(props.product.kind==="zero-point") buildZeroPoint();
    else if(props.product.kind==="pallet") buildPallet();
    else buildTombstone();

    // Selectable objects use their own material clone so highlighting is reversible.
    const originalMats = new Map<THREE.Object3D, THREE.Material | THREE.Material[]>();
    selectable.forEach(o=>{const mesh=o as THREE.Mesh; if(mesh.material){originalMats.set(o,mesh.material); if(Array.isArray(mesh.material)) mesh.material=mesh.material.map(m=>m.clone()); else mesh.material=mesh.material.clone();}});
    const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
    renderer.domElement.addEventListener("pointerdown", onPointer);
    function onPointer(e:PointerEvent){const r=renderer.domElement.getBoundingClientRect();pointer.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(selectable,false)[0];propsNow.onSelectPart(hit?partMap.get(hit.object)??null:null);}

    const particlesCount=700, positions=new Float32Array(particlesCount*3), velocities=new Float32Array(particlesCount);
    for(let i=0;i<particlesCount;i++){positions[i*3]=(Math.random()-.5)*18;positions[i*3+1]=Math.random()*9;positions[i*3+2]=(Math.random()-.5)*18;velocities[i]=.02+Math.random()*.06;}
    const particleGeo=new THREE.BufferGeometry();particleGeo.setAttribute("position",new THREE.BufferAttribute(positions,3));
    const particleMat=new THREE.PointsMaterial({color:"#eaf2fa",size:.045,transparent:true,opacity:0,depthWrite:false});
    const particles=new THREE.Points(particleGeo,particleMat);scene.add(particles);

    let lastCamera="hero";
    function setCamera(preset:string){if(preset===lastCamera)return;lastCamera=preset;const targets:Record<string,[number,number,number]>={hero:[7.5,5.5,8.5],front:[0,3.7,11],side:[11,4,0],top:[0,13,.1]};const p=targets[preset]??targets.hero;camera.position.set(...p);controls.target.set(0,1.4,0);controls.update();}
    let raf=0;
    function animate(){
      raf=requestAnimationFrame(animate);
      const p=propsNow;
      sun.position.set(8*Math.cos(p.sunElevation*Math.PI/180),Math.max(1,8*Math.sin(p.sunElevation*Math.PI/180)),5);
      const bg=p.weather==="rain"?"#657481":p.weather==="snow"?"#b8c5d1":p.weather==="fog"?"#aeb9c2":"#9aa9b8";
      scene.background=new THREE.Color(bg);
      (scene.fog as THREE.FogExp2).color.set(bg);
      (scene.fog as THREE.FogExp2).density=p.weather==="fog"?.018*p.intensity:p.weather==="rain"?.006*p.intensity:.003;
      particleMat.opacity=(p.weather==="clear"?0:p.intensity*(p.weather==="fog"?.12:.72));
      particleMat.size=p.weather==="snow"?.075:.035;
      if(p.product.kind==="vise"){
        const halfTravel=(p.jawOpening/160)*1.48;
        if(dynamic["left-jaw"]) dynamic["left-jaw"].position.x=-halfTravel;
        if(dynamic["right-jaw"]) dynamic["right-jaw"].position.x=halfTravel;
        if(screw) screw.rotation.x=(halfTravel/3.2)*Math.PI*2;
      }
      const ex=p.exploded;
      if(p.product.kind==="vise"){
        if(dynamic.base) dynamic.base.position.y=-ex*.15;
        if(dynamic["left-jaw"]) dynamic["left-jaw"].position.y=ex*.8;
        if(dynamic["right-jaw"]) dynamic["right-jaw"].position.y=ex*.8;
        if(screw) screw.position.z=ex*1.25;
      } else {
        const g=dynamic[Object.keys(dynamic)[0]];
        if(g) g.position.y=1.25+ex*.6;
      }
      const pos=particleGeo.attributes.position as THREE.BufferAttribute;
      for(let i=0;i<particlesCount;i++){let y=pos.getY(i);y-=velocities[i]*(p.weather==="snow"?.45:1)*(0.4+p.intensity);let x=pos.getX(i)+p.wind*.018;if(y<0){y=9;pos.setX(i,(Math.random()-.5)*18);}if(x>9)x=-9;pos.setY(i,y);pos.setX(i,x);}
      pos.needsUpdate=true;
      const selectedId=propsNow.selectedPart;
      selectable.forEach(o=>{const mesh=o as THREE.Mesh;const id=partMap.get(o);const active=!!selectedId&&id===selectedId;const original=originalMats.get(o);if(!original)return;const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mats.forEach(m=>{const mm=m as THREE.MeshStandardMaterial;mm.emissive=new THREE.Color(active?"#f26a21":"#000000");mm.emissiveIntensity=active?.35:0;});});
      setCamera(p.cameraPreset);
      controls.update();renderer.render(scene,camera);
    }
    animate();
    const resize=new ResizeObserver(()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);});
    resize.observe(host);
    apiRef.current={update:(p)=>{propsNow=p;},dispose:()=>{cancelAnimationFrame(raf);resize.disconnect();renderer.domElement.removeEventListener("pointerdown",onPointer);controls.dispose();renderer.dispose();host.removeChild(renderer.domElement);}};
    return ()=>{apiRef.current?.dispose();scene.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)m.geometry.dispose();if(m.material){if(Array.isArray(m.material))m.material.forEach(x=>x.dispose());else m.material.dispose();}});};
  // Scene is deliberately created once; state is passed through update below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(()=>{if(apiRef.current){apiRef.current.update(props);}},[props]);
  return <div className="scene-host" ref={mountRef}/>;
}
