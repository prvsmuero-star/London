// Teacher-supplied data only. No HTML/JS is accepted or executed from a lesson file.
import {SCORE_COUNTS,scoreWeight} from './tmap_score_v27.js';
const fail=m=>{throw Error(m)}, obj=x=>x&&typeof x==='object'&&!Array.isArray(x), str=(x,n=1000)=>typeof x==='string'&&x.trim().length>0&&x.length<=n, arr=(x,min,max)=>Array.isArray(x)&&x.length>=min&&x.length<=max, unique=x=>new Set(x).size===x.length;
const norm=x=>x.trim().toLowerCase().replace(/[‘’]/g,"'").replace(/[.!?]+$/,'').replace(/\s+/g,' ');
const strings=(x,min,max)=>arr(x,min,max)&&x.every(v=>str(v));
const pair=x=>arr(x,2,2)&&x.every(v=>str(v,300));
const fields=(x,required,optional=[])=>obj(x)&&required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k));
function choices(q){return strings(q.choices,2,5)&&unique(q.choices.map(norm))&&strings(q.answers,1,5)&&q.answers.every(x=>q.choices.some(y=>norm(x)===norm(y)));}
function audio(q){return arr(q.audio,1,20)&&q.audio.every(x=>fields(x,['text'],['role'])&&str(x.text,1000)&&(!Object.hasOwn(x,'role')||['M','W','B','G','N'].includes(x.role)));}
const numbered=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+':'+i);
export function builtin(c){return c.book==='T-MAP Starter Basic A-1'&&[1,2,3].includes(c.number);}
export function areaKeys(c,a){if(builtin(c))return Object.entries(SCORE_COUNTS).filter(([p])=>p.startsWith(a)).flatMap(([p,n])=>numbered(p,n));return c.areas?.[a]||[];}
export function hasArea(c,a){return !!c&&['g','l'].includes(a)&&(builtin(c)||Array.isArray(c.areas?.[a]));}
export function hasReading(c){return Object.values(c.keys||{}).some(x=>Array.isArray(x)&&x.length);}
export function validateMaterial(o){
 if(!fields(o,['schema','book','number','title','area','data'])||o.schema!==1||!str(o.book,100)||o.book!==o.book.trim()||o.book.includes('/')||['.','..'].includes(o.book)||!str(o.title,100)||o.title!==o.title.trim()||!Number.isInteger(o.number)||o.number<1||o.number>999||!['g','l'].includes(o.area))fail('교재명 / 제목 / 챕터 번호 / schema:1 / area:g 또는 l을 확인하세요.');
 if(builtin(o))fail('기존 T-MAP 1~3과는 교체하지 않습니다.');
 const d=o.data;let keys=[];
 if(o.area==='g'){
  if(!fields(d,['vocab','groups','concepts','quiz','arrangement','advanced'])||!arr(d.vocab,4,30)||!d.vocab.every(pair)||!unique(d.vocab.map(x=>norm(x[0])))||!unique(d.vocab.map(x=>norm(x[1])))||!obj(d.groups)||!Object.values(d.groups).every(x=>strings(x,1,30)))fail('문법 단어 4~30개, 품사 그룹 및 단계 자료를 확인하세요.');
  const words=d.vocab.map(x=>x[0]), grouped=Object.values(d.groups).flat();if(grouped.length!==words.length||!unique(grouped)||!words.every(w=>grouped.includes(w)))fail('각 단어는 정확히 하나의 그룹에 넣으세요.');
  if(!arr(d.concepts,1,10)||!d.concepts.every(q=>fields(q,['title','rule','desc','ex','prompt','answers','choices'])&&[q.title,q.rule,q.desc,q.prompt].every(x=>str(x))&&arr(q.ex,1,5)&&q.ex.every(pair)&&choices(q)))fail('문법 개념 1~10개: 설명·예문·확인 문제 필요');
  const mc=q=>fields(q,['prompt','answers','choices'],['instruction','full','kr','explanation','audio'])&&str(q.prompt)&&choices(q)&&['instruction','full','kr','explanation','audio'].every(k=>!Object.hasOwn(q,k)||str(q[k]));
  if(!arr(d.quiz,1,40)||!d.quiz.every(mc)||!arr(d.advanced,1,20)||!d.advanced.every(mc))fail('개념확인 1~40개, 실력향상 1~20개: 보기·정답 확인');
  if(!arr(d.arrangement,1,20)||!d.arrangement.every(q=>fields(q,['kr','prompt','full','answers','chunks'])&&[q.kr,q.prompt,q.full].every(x=>str(x))&&strings(q.answers,1,5)&&strings(q.chunks,2,40)&&q.answers.some(x=>norm(x)===norm(q.chunks.join(' ')))))fail('문장 배열 1~20개: 단어 순서와 정답 확인');
  keys=[...numbered('g0',d.vocab.length),...numbered('g1',d.vocab.length),...numbered('g3',d.quiz.length),...numbered('g4',d.arrangement.length),...numbered('g5',d.advanced.length)];
 }else{
  if(!fields(d,['words','stages','meanings'])||!arr(d.words,4,40)||!d.words.every(w=>arr(w,3,3)&&w.every(x=>str(x,300)))||!unique(d.words.map(x=>norm(x[0])))||!unique(d.words.map(x=>norm(x[1])))||!arr(d.stages,5,5)||!obj(d.meanings)||!Object.values(d.meanings).every(x=>str(x,300)))fail('듣기 단어 4~40개와 5단계 자료를 확인하세요.');
  // Generate vocabulary questions in the same stable order for every upload.
  const [v,mc,order,exam,dict]=d.stages;if(!Array.isArray(v)||v.length!==0)fail('듣기 stages[0]은 빈 배열로 두세요. 단어 문제는 자동 생성합니다.');
  if(!arr(mc,1,20)||!arr(order,1,30)||!arr(exam,1,4)||!arr(dict,1,60))fail('듣기 회화 1~20, 배열 1~30, 실전 1~4, 받아쓰기 1~60문장');
  const common=q=>obj(q)&&str(q.prompt)&&audio(q);
  const multi=q=>common(q)&&strings(q.options,2,5)&&unique(q.options)&&str(q.answer)&&q.options.includes(q.answer)&&str(q.reveal)&&str(q.kr);
  if(!mc.every(q=>q.type==='mc'&&multi(q))||!exam.every(q=>q.type==='exam'&&multi(q)&&Number.isInteger(q.book)&&q.book>=1&&q.book<=999))fail('듣기 객관식의 음성·보기·정답·해석·문제 번호 확인');
  if(!order.every(q=>q.type==='order'&&common(q)&&strings(q.words,2,40)&&q.answer===q.words.join(' ')&&str(q.reveal)&&str(q.kr)))fail('듣기 배열의 단어 순서와 정답 확인');
  if(!dict.every(q=>q.type==='listen'&&common(q)&&str(q.display)&&q.display.includes('____')&&Number.isInteger(q.book)&&q.book>=1&&q.book<=999&&Number.isInteger(q.page)&&q.page>=1&&q.page<=9999))fail('받아쓰기의 교재 페이지·문제 번호·빈칸·음성 확인');
  for(const stage of d.stages.slice(1))for(const q of stage)if(Object.keys(q).some(k=>!['type','prompt','audio','display','options','answer','reveal','kr','words','book','page','choiceKr'].includes(k)))fail('지원하지 않는 듣기 필드가 있습니다.');
  keys=[...numbered('l0',d.words.length*3),...numbered('l1',mc.length),...numbered('l2',order.length),...numbered('l3',exam.length)];
 }
 const payload=JSON.stringify(o);if(new TextEncoder().encode(payload).length>350000||!keys.every(scoreWeight))fail('자료가 너무 크거나 배점 범위를 벗어났습니다.');
 return {material:o,payload,keys,max:keys.reduce((n,k)=>n+scoreWeight(k),0)};
}
export function listeningData(d){const first=[];for(let i=0;i<d.words.length;i++){const [en,kr]=d.words[i];first.push({type:'pron',prompt:'발음을 듣고 따라 말하세요.',display:en,answer:en,reveal:en,kr,audio:[{text:en}]});for(let direction=0;direction<2;direction++)first.push({type:'vocab',prompt:direction?'한글 뜻을 보고 영어를 고르세요.':'영어를 보고 한글 뜻을 고르세요.',display:direction?kr:en,answer:direction?en:kr,reveal:en,kr,wi:i,direction});}return [first,...d.stages.slice(1)];}
export async function loadMaterial(ctx,c,a){if(builtin(c))return null;const {D,db}=ctx;const snap=await D.getDocFromServer(D.doc(db,'areaMaterials',c.id,'areas',a));if(!snap.exists())fail('영역 자료가 없습니다.');const r=snap.data(),v=validateMaterial(JSON.parse(r.payload));if(v.material.book!==c.book||v.material.number!==c.number||v.material.area!==a||JSON.stringify(v.keys)!==JSON.stringify(r.keys)||JSON.stringify(v.keys)!==JSON.stringify(areaKeys(c,a)))fail('자료와 등록 정보가 일치하지 않습니다.');return v.material;}
export async function registerMaterial(ctx,v){const {D,db}=ctx,o=v.material;const dirs=await D.getDocsFromServer(D.collection(db,'contentDirectory'));const matches=dirs.docs.filter(x=>x.data().book.normalize('NFKC').toLowerCase()===o.book.normalize('NFKC').toLowerCase()&&x.data().number===o.number);if(matches.length>1)fail('같은 교재·챕터가 중복 등록되어 있습니다.');const existing=matches[0];if(existing&&existing.data().book!==o.book)fail('기존 교재 이름과 정확히 일치시켜 주세요.');const id=existing?.id||Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(o.book.normalize('NFKC').toLowerCase()+'|'+o.number))),b=>b.toString(16).padStart(2,'0')).join('');
 const cr=D.doc(db,'contents',id),dr=D.doc(db,'contentDirectory',id),ar=D.doc(db,'areaDirectory',id),mr=D.doc(db,'areaMaterials',id,'areas',o.area);
 await D.runTransaction(db,async tx=>{const [cs,ds,as,ms]=await Promise.all([cr,dr,ar,mr].map(r=>tx.get(r)));if(ms.exists()||as.exists()&&Object.hasOwn(as.data(),o.area))fail('이미 등록된 영역입니다. 기존 기록 보호를 위해 덮어쓰지 않습니다.');if(cs.exists()!==ds.exists())fail('교재 정보가 일치하지 않습니다.');if(ds.exists()){const x=ds.data();if(x.book!==o.book||x.number!==o.number)fail('교재 정보가 일치하지 않습니다.');}else{const keys={vocab:[],sentence:[],arrange:[],quiz:[],comprehension:[]},base={book:o.book,number:o.number,title:o.title};const payload=JSON.stringify({...base,vocabulary:[],sentences:[],translations:[],quizzes:[],comprehension:[],stageOrder:[]});tx.set(cr,{...base,payload,keys,createdAt:D.serverTimestamp()});tx.set(dr,{...base,keys,visible:false});}tx.set(mr,{payload:v.payload,keys:v.keys,createdAt:D.serverTimestamp()});tx.set(ar,{...(as.exists()?as.data():{}),[o.area]:v.keys});});return id;
}
