import {hasArea} from './tmap_material_v27.js';
const cfg={apiKey:"AIzaSyASiMcu1ZiI4D7o3ZjLNPhZQeIuDxGV6dY",authDomain:"london-a9997.firebaseapp.com",projectId:"london-a9997",storageBucket:"london-a9997.firebasestorage.app",messagingSenderId:"296905640071",appId:"1:296905640071:web:bf2ec615d210b4bd81d022"};
export const BOOK='T-MAP Starter Basic A-1', TEACHER='0fxLQmx4YEPXygI8zmqhdlKZW4k2', sync=true;
export const labels={vocab:'단어 학습',sentence:'문장 읽기',arrange:'문장 배열',quiz:'빈칸 채우기',comprehension:'내용 이해'};
export const grammar=['단어 학습','문법 핵심 개념','개념확인','문장 배열','실력향상'],listening=['단어 학습','핵심 회화 표현','듣고 문장 배열','실전 듣기평가','빈칸 받아쓰기'];
export const $=id=>document.getElementById(id), assigned=cl=>Array.isArray(cl.bookNames)?cl.bookNames:['Not All Londoners Wear Hats'];
export const stageAvailable=hasArea;
export const url=(page,params={})=>page+'?'+new URLSearchParams({...params,...(sync?{sync:'1'}:{})});
export const stamp=t=>t?.toDate?new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(t.toDate()):'';
export function el(tag,text,parent,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.append(n);return n;}
export function link(text,href,parent,cls='btn'){const a=el('a',text,parent,cls);a.href=href;return a;}
export async function connect(role){const [F,A,D]=await Promise.all(['app','auth','firestore'].map(s=>import(`https://www.gstatic.com/firebasejs/13.4.0/firebase-${s}.js`)));const name=role==='teacher'?'[DEFAULT]':'student-test';const app=F.getApps().find(x=>x.name===name)||(role==='teacher'?F.initializeApp(cfg):F.initializeApp(cfg,name));const auth=A.getAuth(app),db=D.getFirestore(app);await auth.authStateReady();const user=auth.currentUser;if(!user||((user.uid===TEACHER)!==(role==='teacher')))throw Error(role==='teacher'?'선생님 로그인이 필요합니다.':'학생 로그인이 필요합니다.');const ctx={A,D,auth,db,uid:user.uid};A.onAuthStateChanged(auth,u=>{if(u?.uid!==user.uid)location.replace(role==='teacher'?'london_v27_teacher.html':'london_v27.html')});if(role==='student'){const st=await D.getDocFromServer(D.doc(db,'students',user.uid));if(!st.exists())throw Error('학생 정보가 없습니다.');ctx.profile=st.data();const cl=await D.getDocFromServer(D.doc(db,'classes',ctx.profile.classId));if(!cl.exists()||cl.data().active===false)throw Error('소속 반이 비활성 상태입니다.');ctx.classData=cl.data();}return ctx;}
export async function catalog(ctx){const {D,db}=ctx;const [s,a]=await Promise.all(['contentDirectory','areaDirectory'].map(k=>D.getDocsFromServer(D.collection(db,k))));const areas=new Map(a.docs.map(d=>[d.id,d.data()]));return s.docs.map(d=>({id:d.id,...d.data(),areas:areas.get(d.id)||{}})).sort((a,b)=>a.book.localeCompare(b.book)||a.number-b.number);}
export function allowed(ctx,c){return c?.visible===true&&assigned(ctx.classData).includes(c.book);}
export function localKey(uid,id,a){return `tmap-v20:${uid}:${id}:${a}`;}
export function localDone(uid,id,a){try{return JSON.parse(localStorage.getItem(localKey(uid,id,a)+':done')||'{}')}catch{return {}}}
export function remember(uid,id,a,stage){try{const m=localDone(uid,id,a);if(!m[stage]){m[stage]=new Date().toISOString();localStorage.setItem(localKey(uid,id,a)+':done',JSON.stringify(m));}}catch(e){console.warn('Local save unavailable',e)}}
export function stageRef(ctx,id,uid,stage){return ctx.D.doc(ctx.db,'tmapAreaLearning',id,'students',uid,'stages',stage);}
export async function remoteDone(ctx,id,uid=ctx.uid){const {D,db}=ctx;const s=await D.getDocsFromServer(D.collection(db,'tmapAreaLearning',id,'students',uid,'stages'));return Object.fromEntries(s.docs.map(d=>[d.id,d.data().completedAt]));}
export async function readingDone(ctx,c,uid=ctx.uid){const {D,db}=ctx;const r=await D.getDocFromServer(c.id==='legacy'?D.doc(db,'learning',uid):D.doc(db,'chapterLearning',c.id,'students',uid));return r.exists()?r.data():{completed:{},earned:[]};}
export async function createStage(ctx,c,stage){const {D,db}=ctx;if(!sync)throw Error('시험 모드');if(ctx.auth.currentUser?.uid!==ctx.uid)throw Error('로그인 변경');const r=stageRef(ctx,c.id,ctx.uid,stage);await D.runTransaction(db,async tx=>{const old=await tx.get(r);if(!old.exists())tx.set(r,{completedAt:D.serverTimestamp()});});}

export async function scoreRecord(ctx,id,uid=ctx.uid){const {D,db}=ctx;const r=await D.getDocFromServer(D.doc(db,'tmapScores',id,'students',uid));return r.exists()?r.data().earned||[]:[];}
export async function appendScore(ctx,id,ids){const {D,db}=ctx;const ref=D.doc(db,'tmapScores',id,'students',ctx.uid);return D.runTransaction(db,async tx=>{const old=await tx.get(ref),prev=old.exists()?old.data().earned:[];const add=ids.filter(k=>!prev.includes(k)).slice(0,3);if(add.length)tx.set(ref,{earned:[...prev,...add],updatedAt:D.serverTimestamp()});return [...prev,...add];});}
