import {loadMaterial,areaKeys,listeningData} from './tmap_material_v27.js';
import {BOOK,sync,$,link,url,connect,catalog,allowed,stageAvailable,localKey,localDone,remember,remoteDone,createStage,stamp,scoreRecord,appendScore} from './tmap_common_v27.js';
import {areaScore,scoreWeight} from './tmap_score_v27.js';
const area=document.body.dataset.area;let accepted=new Set();let scoreRemote=[],scoreOK=false,volatile=new Set(),scoreTimer=null;
const scoreKey=()=>`tmap-v26:${ctx.uid}:${c.id}:${area}:earned`;
function localScore(){let v=[];try{v=JSON.parse(localStorage.getItem(scoreKey())||'[]')}catch{}return [...new Set([...(Array.isArray(v)?v:[]),...volatile])].filter(k=>typeof k==='string'&&k.startsWith(area)&&accepted.has(k)&&scoreWeight(k));}
function scoreUI(){const all=[...new Set([...scoreRemote,...localScore()])];$('areaPoints').textContent='이 챕터 점수 '+areaScore(all,area)+'점'+(localScore().some(k=>!scoreRemote.includes(k))?' · 서버 저장 대기':(scoreOK?' · 서버 확인':' · 서버 조회 전'));}
let ctx,c,remote={},pending=false,remoteOK=false;
const valid=i=>/^[1-5]$/.test(String(i));
function notice(t,error=false){$('syncStatus').textContent=t;$('syncStatus').className=error?'err':'muted';}
function history(){const dates=Object.entries(remote).filter(([k])=>k.startsWith(area)).map(([k,v])=>k.slice(1)+'단계 '+(stamp(v)||'저장 완료'));$('remoteHistory').textContent=dates.length?'최초 서버 저장: '+dates.join(' / '):'서버 완료 기록 없음';}
async function push(){
 if(!ctx||!c||pending)return;
 pending=true;$('retrySync').disabled=true;
 try{
  if(!remoteOK){remote=await remoteDone(ctx,c.id);remoteOK=true;}
  // Re-scan after every awaited write to catch a completion occurring during sync.
  let written=false;
  while(true){const i=Object.keys(localDone(ctx.uid,c.id,area)).find(k=>valid(k)&&!remote[area+k]);if(i){await createStage(ctx,c,area+i);remote[area+i]=true;written=true;continue;}if(written){remote=await remoteDone(ctx,c.id);written=false;continue;}break;}
  history();if(!scoreOK){scoreRemote=await scoreRecord(ctx,c.id);scoreOK=true;}while(true){const ids=localScore().filter(k=>!scoreRemote.includes(k)).slice(0,3);if(!ids.length)break;scoreRemote=await appendScore(ctx,c.id,ids);scoreUI();}scoreUI();notice('완료 및 점수 서버 저장 확인');
 }catch(e){remoteOK=false;scoreOK=false;notice('서버 저장/조회 실패 · 기기 기록은 유지됩니다. 다시 저장을 눌러 주세요. '+(e.code||e.message),true);}
 finally{pending=false;$('retrySync').disabled=false;if(scoreOK&&(localScore().some(k=>!scoreRemote.includes(k))||Object.keys(localDone(ctx.uid,c.id,area)).some(k=>valid(k)&&!remote[area+k])))void push();}
}
try{
 ctx=await connect('student');const id=new URLSearchParams(location.search).get('chapter');c=(await catalog(ctx)).find(v=>v.id===id);
 if(!allowed(ctx,c)||!stageAvailable(c,area))throw Error('배정되지 않았거나 준비되지 않은 학습 영역입니다.');
 $('backHub').href=url('tmap_hub_v27.html',{chapter:id});$('areaWho').textContent=ctx.profile.name+' · '+ctx.classData.name;
 const material=await loadMaterial(ctx,c,area);accepted=new Set(areaKeys(c,area));window.tmapCtx={number:c.number,title:c.title,key:localKey(ctx.uid,id,area)+':state:v26',material:material?material.data:null};if(material&&area==='l')window.tmapCtx.listeningData=listeningData(material.data);
 window.tmapAward=(sub,i)=>{const k=area+sub+':'+i;if(!accepted.has(k)||!scoreWeight(k))return;volatile.add(k);try{localStorage.setItem(scoreKey(),JSON.stringify(localScore()))}catch{}scoreUI();clearTimeout(scoreTimer);scoreTimer=setTimeout(push,250);};
 const scoreEl=document.createElement('p');scoreEl.id='areaPoints';scoreEl.style.fontWeight='bold';$('syncStatus').before(scoreEl);scoreUI();
 window.tmapRemoteDone=i=>!!remote[area+i];
 window.tmapStageDone=i=>{if(!Number.isInteger(i)||!valid(i))return;remember(ctx.uid,id,area,i);if(!remote[area+i]&&!pending)void push();};
 $('retrySync').hidden=false;$('retrySync').onclick=push;notice('완료 기록 및 점수 서버 확인 중…');
 try{remote=await remoteDone(ctx,id);remoteOK=true;history();}catch(e){notice('서버 조회 실패 · 기기 학습은 가능합니다. '+(e.code||e.message),true);}
 $('gate').hidden=true;$('lessonMain').hidden=false;const script=document.createElement('script');script.textContent=$('engine').textContent;document.body.append(script);
 void push();
}catch(e){$('gate').textContent='학습 연결 실패: '+(e.code||e.message);link('학생 홈으로','london_v27.html',$('gate'));}
