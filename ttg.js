import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas=document.querySelector("#c");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x244b39);
scene.fog=new THREE.Fog(0x244b39,7,16);

// Model SolidWorks memakai sumbu Z sebagai arah tinggi: jangan diputar rebah.
const camera=new THREE.PerspectiveCamera(34,1,.05,60);
camera.up.set(0,0,1);
camera.position.set(3.5,-4.8,2.65);
const controls=new OrbitControls(camera,canvas);
controls.target.set(.60,.40,.82);
controls.enableDamping=true;
controls.dampingFactor=.06;
controls.autoRotate=true;
controls.autoRotateSpeed=.45;
controls.minDistance=1.8;
controls.maxDistance=6.5;
controls.maxPolarAngle=Math.PI*.49;

scene.add(new THREE.HemisphereLight(0xeaf6ff,0x68704b,1.8));
const sun=new THREE.DirectionalLight(0xffe2a3,3.2);
sun.position.set(-3,-4,6); scene.add(sun);
const fill=new THREE.DirectionalLight(0xc9e8ff,1.2);
fill.position.set(4,2,3);scene.add(fill);

// Tanah, garis tipis, bayangan kontak, matahari dan berkas sinarnya.
const ground=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshStandardMaterial({color:0x87936c,roughness:1}));
ground.position.set(.6,.4,-.035);scene.add(ground);
const grid=new THREE.GridHelper(18,36,0xc2c99a,0xc2c99a);
grid.rotation.x=Math.PI/2;grid.position.set(.6,.4,-.025);
grid.material.transparent=true;grid.material.opacity=.13;scene.add(grid);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.85,48),new THREE.MeshBasicMaterial({color:0x17251a,transparent:true,opacity:.28,depthWrite:false}));
shadow.scale.set(1.45,.82,1);shadow.position.set(.62,.4,-.018);scene.add(shadow);
const sunBall=new THREE.Mesh(new THREE.SphereGeometry(.16,24,16),new THREE.MeshBasicMaterial({color:0xffd36c}));
sunBall.position.set(-2.25,1.55,3.05);scene.add(sunBall);
const rayMat=new THREE.LineBasicMaterial({color:0xffd98b,transparent:true,opacity:.52});
for(let i=0;i<6;i++){
 const a=new THREE.Vector3(-2.18+i*.07,1.5-i*.05,2.9);
 const b=new THREE.Vector3(.05+i*.1,.35+i*.07,1.6);
 scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),rayMat));
}

const info=[
["01","Rangka sasis hollow galvanis","Rangka utama penopang seluruh unit."],
["02","Roda caster","Membantu memindahkan alat."],
["03","Tangki pra-filtrasi atas","Tempat air gambut masuk sebelum disaring."],
["04","Media karbon cangkang sawit","Membantu menjerap sebagian zat organik penyebab warna dan bau."],
["05","Media zeolit dan pasir silika","Media penyaringan partikel dan pertukaran ion tertentu."],
["06","Pipa gravitasi dan ball valve","Mengalirkan air antartahap dan mengatur debit."],
["07","Bak desalinasi dan insulasi","Wadah pemanasan air sebelum penguapan."],
["08","Plat absorber bergelombang","Menyerap panas matahari."],
["09","Talang embun dan pipa distilat","Mengalirkan air kondensat ke penampung."],
["10","Kaca kondensor double slope","Meneruskan cahaya dan menjadi permukaan pengembunan uap."],
["11","Keran kuras residu","Mengeluarkan sisa air pekat dari bak."],
["12","Tangki penampung air bersih","Menampung hasil distilasi."]
];
const list=document.querySelector("#list"),detail=document.querySelector("#detail");
const parts={},raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let selected=null,model=null;
function showPart(id){
 selected=id;
 const d=info.find(x=>x[0]===id);
 detail.innerHTML=d?`<h2>${d[1]}</h2><p>${d[2]}</p>`:"<h2>Pilih komponen</h2><p>Pilih bagian model atau daftar komponen untuk melihat fungsinya.</p>";
 list.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.id===id));
}
info.forEach(([id,name])=>{const li=document.createElement("li"),b=document.createElement("button");b.textContent=name;b.dataset.id=id;b.onclick=()=>showPart(id);li.append(b);list.append(li);});
new GLTFLoader().load("ttg%20model.glb",g=>{
 model=g.scene;scene.add(model);
 model.traverse(o=>{
  if(!o.isMesh)return;
  const n=(o.parent?.name||"")+" "+o.name;
  if(n.includes("10_Kaca_Kondensor")){
   const mats=Array.isArray(o.material)?o.material:[o.material];
   mats.forEach(m=>{m.transparent=true;m.opacity=.24;m.metalness=0;m.roughness=.08;m.depthWrite=false;m.side=THREE.DoubleSide;m.color.set(0xb9e7f0);});
  }
  for(const [id] of info) if(n.includes(id+"_")) parts[id]??=[];
  for(const [id] of info) if(n.includes(id+"_")) parts[id].push(o);
 });
},undefined,e=>{detail.innerHTML="<h2>Model gagal dimuat</h2><p>Pastikan file ttg%20model.glb berada satu folder dengan ttg.js.</p>";console.error(e);});

let down=null;
canvas.addEventListener("pointerdown",e=>{down=[e.clientX,e.clientY];});
canvas.addEventListener("pointerup",e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
 const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));
 raycaster.setFromCamera(pointer,camera);
 const hits=raycaster.intersectObject(model,true);
 if(hits.length){let o=hits[0].object;while(o&&o!==model&&!o.name.match(/^(0[1-9]|1[0-2])_/))o=o.parent;const m=o?.name.match(/^(0[1-9]|1[0-2])_/);if(m)showPart(m[1]);}
});
const rotate=document.querySelector("#rot");
rotate?.addEventListener("click",()=>{controls.autoRotate=!controls.autoRotate;rotate.setAttribute("aria-pressed",String(controls.autoRotate));rotate.textContent=controls.autoRotate?"Ⅱ  Putar otomatis":"▶  Putar otomatis";});
const explode=document.querySelector("#ex");
explode?.addEventListener("input",()=>{if(model)model.position.z=(Number(explode.value)-1)*.0;});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);resize();
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
