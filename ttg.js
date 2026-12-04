import*as T from'three';import{OrbitControls}from'three/addons/controls/OrbitControls.js';
import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import{RoomEnvironment}from'three/addons/environments/RoomEnvironment.js';
// id: [nama, fungsi, arah bongkar (x,y,z) dalam meter, sumbu Z = atas]
const D={'01':['Rangka sasis hollow galvanis','Rangka penopang seluruh unit. Besi hollow galvanis tahan karat untuk pemakaian di luar ruangan.',[0,0,0]],
'02':['Roda caster (4 unit)','Membuat alat mudah digeser, misalnya ke tempat yang lebih terkena matahari.',[0,0,-.35]],
'03':['Tangki pra-filtrasi atas','Tempat air gambut dituang. Dari sini air mengalir turun dengan gravitasi.',[0,0,.95]],
'04':['Media karbon cangkang sawit','Menjerap zat organik terlarut penyebab warna cokelat dan bau.',[0,0,.62]],
'05':['Media zeolit dan pasir silika','Pasir silika menahan partikel, zeolit menukar ion terlarut tertentu.',[0,0,.32]],
'06':['Pipa gravitasi dan ball valve','Mengalirkan air tersaring ke bak desalinasi tanpa pompa. Ball valve mengatur debit.',[-.55,0,.1]],
'07':['Bak desalinasi dan insulasi sawit','Tempat air diuapkan. Insulasi dari bahan sawit menahan panas agar tidak terbuang.',[0,0,0]],
'08':['Plat absorber bergelombang','Menyerap panas matahari. Bentuk bergelombang memperluas permukaan penguapan.',[0,0,.22]],
'09':['Talang embun dan pipa distilat','Menampung embun yang menetes dari kaca dan mengalirkannya ke tangki air bersih.',[0,0,.5]],
'10':['Kaca kondensor double slope','Meneruskan sinar matahari, lalu mengembunkan uap air di sisi dalamnya.',[0,0,.85]],
'11':['Keran kuras residu garam','Mengeluarkan sisa air pekat dan endapan garam dari bak desalinasi.',[.55,0,0]],
'12':['Tangki penampung air bersih','Menampung air hasil penyulingan.',[0,-.55,-.2]]};
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,cv=document.getElementById('c');
const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=T.ACESFilmicToneMapping;
const S=new T.Scene();S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const cam=new T.PerspectiveCamera(35,1,.1,50);cam.position.set(4.6,2.8,3.4);
const C=new OrbitControls(cam,cv);C.enableDamping=true;C.autoRotate=!RM;C.autoRotateSpeed=1.2;C.maxPolarAngle=Math.PI*.52;
const home=new T.Vector3(.6,1,-.4),tgt=home.clone();C.target.copy(home);
const P={};let sel=null,cur=RM?0:1,goal=cur;const ex=document.getElementById('ex');ex.value=cur;
new GLTFLoader().load('ttg%20model.glb',g=>{const r=g.scene;r.rotation.x=-Math.PI/2;S.add(r);
 r.traverse(o=>{const id=o.name.slice(0,2);if(/^\d\d_/.test(o.name)&&D[id]&&!P[id]){const p=P[id]={n:o,dir:new T.Vector3(...D[id][2]),m:[]};
  o.traverse(m=>{if(m.isMesh){m.material=m.material.clone();p.m.push(m)}})}});
 if(!RM)setTimeout(()=>{goal=0;ex.value=0},900)});
function pick(id){sel=sel===id?null:id;const d=document.getElementById('detail');
 d.innerHTML=sel?`<h2>${D[sel][0]}</h2><p>${D[sel][1]}</p>`:'<h2>Pilih komponen</h2><p>Ketuk bagian pada model atau daftar di bawah untuk melihat fungsinya.</p>';
 document.querySelectorAll('#list button').forEach(b=>b.classList.toggle('on',b.dataset.id===sel));
 for(const k in P)P[k].m.forEach(m=>{const on=!sel||k===sel;m.material.transparent=!on;m.material.opacity=on?1:.12;m.material.emissive?.set(sel&&on?0x0a5f7a:0)});C.autoRotate=false}
const L=document.getElementById('list');for(const id in D){const li=document.createElement('li'),b=document.createElement('button');b.textContent=D[id][0].split(' (')[0];b.dataset.id=id;b.onclick=()=>pick(id);li.append(b);L.append(li)}
let d0;cv.addEventListener('pointerdown',e=>{d0=[e.clientX,e.clientY];C.autoRotate=false;rot.setAttribute('aria-pressed',false)});
cv.addEventListener('pointerup',e=>{if(!d0||Math.hypot(e.clientX-d0[0],e.clientY-d0[1])>5)return;const q=new T.Raycaster(),r=cv.getBoundingClientRect();
 q.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),cam);const h=q.intersectObjects(S.children,true).find(i=>i.object.isMesh&&i.object.material.opacity>.5);
 if(!h)return;for(const k in P)if(P[k].m.includes(h.object))return pick(k)});
const rot=document.getElementById('rot');rot.setAttribute('aria-pressed',!RM);rot.onclick=()=>{C.autoRotate=!C.autoRotate;rot.setAttribute('aria-pressed',C.autoRotate)};
ex.oninput=()=>{goal=cur=+ex.value};
function size(){const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}new ResizeObserver(size).observe(cv);size();R.setAnimationLoop(()=>{cur+=(goal-cur)*.07;if(Math.abs(goal-cur)<.001)cur=goal;if(!document.activeElement||document.activeElement!==ex)ex.value=cur;
 for(const k in P)P[k].n.position.copy(P[k].dir).multiplyScalar(cur);
 if(sel&&P[sel])new T.Box3().setFromObject(P[sel].n).getCenter(tgt);else tgt.copy(home);C.target.lerp(tgt,.08);C.update();R.render(S,cam)});
const st=[[0,'#1c0f07'],[.2,'#3b2210'],[.4,'#6b4a22'],[.58,'#a8823f'],[.75,'#7fb7b0'],[.9,'#35b8ea'],[1,'#8ee0ff']],lab=['Air gambut pekat','Disaring','Diuapkan','Mengembun','Air jernih'],hx=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
const lum=c=>{const[r,g,b]=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
function theme(){const p=Math.min(1,Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)));
 let i=st.findIndex((s,k)=>p<=st[k+1]?.[0]),a=hx(st[i][1]),b=hx(st[i+1][1]),t=(p-st[i][0])/(st[i+1][0]-st[i][0]);
 const c=a.map((v,k)=>Math.round(v+(b[k]-v)*t)),s=document.documentElement.style;
 s.setProperty('--bg',`rgb(${c})`);s.setProperty('--ink',lum(c)<.18?'#f6e8d0':'#07222f');
 document.getElementById('stageText').textContent=lab[Math.min(4,Math.floor(p*5))]}
addEventListener('scroll',theme,{passive:true});addEventListener('resize',theme);theme();
