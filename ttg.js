import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas=document.querySelector("#c");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x244b39);
scene.fog=new THREE.Fog(0x244b39,9,22);

// Coordinate model: Z is vertical (wheels at Z≈0, filter tank at Z≈1.4).
const camera=new THREE.PerspectiveCamera(32,1,.01,100);
camera.up.set(0,0,1);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true;
controls.dampingFactor=.07;
controls.autoRotate=true;
controls.autoRotateSpeed=.35;
controls.minDistance=.8;
controls.maxDistance=12;
controls.maxPolarAngle=Math.PI*.48;

scene.add(new THREE.HemisphereLight(0xeaf6ff,0x65734b,1.7));
const sun=new THREE.DirectionalLight(0xffe2a3,3.0);
sun.position.set(-3,-4,7);scene.add(sun);
const fill=new THREE.DirectionalLight(0xc9e8ff,1.15);
fill.position.set(4,3,4);scene.add(fill);

const ground=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:0x87936c,roughness:1}));
ground.position.z=-.045;scene.add(ground);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.8,48),new THREE.MeshBasicMaterial({color:0x17251a,transparent:true,opacity:.24,depthWrite:false}));
shadow.scale.set(1.3,.82,1);shadow.position.set(.6,.4,-.025);scene.add(shadow);
const sunBall=new THREE.Mesh(new THREE.SphereGeometry(.14,24,16),new THREE.MeshBasicMaterial({color:0xffd36c}));
sunBall.position.set(-2.1,1.4,3.1);scene.add(sunBall);
const rayMat=new THREE.LineBasicMaterial({color:0xffd98b,transparent:true,opacity:.35});
for(let i=0;i<5;i++){
 const a=new THREE.Vector3(-2.05+i*.08,1.35-i*.05,2.95);
 const b=new THREE.Vector3(.05+i*.10,.35+i*.06,1.55);
 scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),rayMat));
}

const info=[
["01","Rangka sasis hollow galvanis","Rangka utama penopang seluruh unit."],
["02","Roda caster","Membantu memindahkan alat."],
["03","Tangki pra-filtrasi atas","Tempat air gambut masuk sebelum disaring."],
["04","Media karbon cangkang sawit","Membantu menjerap sebagian zat organik penyebab warna dan bau."],
["05","Media zeolit dan pasir silika","Media penyaringan partikel dan pertukaran ion tertentu."],
["06","Pipa gravitasi dan ball valve","Mengalirkan air antartahap dan mengatur debit."],
["07","Bak desalinasi dan insulasi","Wadah air sebelum proses penguapan."],
["08","Plat absorber bergelombang","Menyerap panas matahari."],
["09","Talang embun dan pipa distilat","Mengalirkan air kondensat ke penampung."],
["10","Kaca kondensor double slope","Meneruskan cahaya dan menjadi permukaan pengembunan uap."],
["11","Keran kuras residu","Mengeluarkan sisa air pekat dari bak."],
["12","Tangki penampung air bersih","Menampung hasil distilasi."]
];
const list=document.querySelector("#list"),detail=document.querySelector("#detail");
const parts={};let model=null,selected=null;
function showPart(id){
 selected=id;const d=info.find(x=>x[0]===id);
 detail.innerHTML=d?`<h2>${d[1]}</h2><p>${d[2]}</p>`:"<h2>Pilih komponen</h2><p>Pilih bagian model atau daftar komponen untuk melihat fungsinya.</p>";
 list.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.id===id));
}
info.forEach(([id,name])=>{const li=document.createElement("li"),b=document.createElement("button");b.textContent=name;b.dataset.id=id;b.onclick=()=>showPart(id);li.append(b);list.append(li);});

new GLTFLoader().load("ttg%20model.glb",g=>{
 model=g.scene;
 // Correct any source pivot/offset and fit the entire assembly to the viewer.
 const box=new THREE.Box3().setFromObject(model);
 const size=box.getSize(new THREE.Vector3());
 const center=box.getCenter(new THREE.Vector3());
 // Keep source Z-up; center horizontally over the ground and place lowest point at ground.
 model.position.x-=center.x-.6;
 model.position.y-=center.y-.4;
 model.position.z-=box.min.z;
 scene.add(model);
 const fullBox=new THREE.Box3().setFromObject(model);
 const fullSize=fullBox.getSize(new THREE.Vector3());
 const target=fullBox.getCenter(new THREE.Vector3());
 target.z=fullSize.z*.52;
 controls.target.copy(target);
 const maxDim=Math.max(fullSize.x,fullSize.y,fullSize.z);
 const distance=(maxDim*.5)/Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*1.65;
 // View from front-right and above enough to clearly show the upright height.
 camera.position.set(target.x+distance*.72,target.y-distance*.95,target.z+distance*.82);
 camera.near=Math.max(.01,distance/100);camera.far=distance*20;camera.updateProjectionMatrix();
 controls.minDistance=maxDim*.8;controls.maxDistance=maxDim*7;
 // Apply true transparent, non-mirror glass to the condenser surfaces.
 model.traverse(o=>{
  if(!o.isMesh)return;
  const label=(o.name+" "+(o.parent?.name||"")).toLowerCase();
  if(label.includes("10_kaca_kondensor")){
   const mats=Array.isArray(o.material)?o.material:[o.material];
   mats.forEach(m=>{m.transparent=true;m.opacity=.22;m.metalness=0;m.roughness=.12;m.depthWrite=false;m.side=THREE.DoubleSide;m.color.set(0xc7edf4);});
  }
  const match=label.match(/(0[1-9]|1[0-2])_/);
  if(match){const id=match[1];(parts[id]??=[]).push(o);}
 });
 // Initial state shows the complete assembled machine, never an exploded state.
 const slider=document.querySelector("#ex");if(slider)slider.value=0;
},undefined,e=>{
 detail.innerHTML="<h2>Model gagal dimuat</h2><p>Pastikan file ttg model.glb berada satu folder dengan halaman website.</p>";
 console.error(e);
});

let down=null;
canvas.addEventListener("pointerdown",e=>down=[e.clientX,e.clientY]);
canvas.addEventListener("pointerup",e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!model)return;
 const r=canvas.getBoundingClientRect(),p=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));
 const ray=new THREE.Raycaster();ray.setFromCamera(p,camera);
 const hit=ray.intersectObject(model,true)[0];if(!hit)return;
 let o=hit.object,found=null;
 while(o&&o!==model){const m=o.name.match(/(0[1-9]|1[0-2])_/);if(m){found=m[1];break;}o=o.parent;}
 if(found)showPart(found);
});
const rotate=document.querySelector("#rot");
if(rotate){rotate.setAttribute("aria-pressed","true");rotate.onclick=()=>{controls.autoRotate=!controls.autoRotate;rotate.setAttribute("aria-pressed",String(controls.autoRotate));rotate.textContent=controls.autoRotate?"Ⅱ  Putar otomatis":"▶  Putar otomatis";};}
const explode=document.querySelector("#ex");
if(explode){explode.value=0;explode.disabled=true;explode.title="Model ditampilkan dalam posisi rakitan penuh";}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);resize();
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
