/* Standalone local protocol viewer for Diary; parser and comparison engine originate from Calculators 1.4.0. */
import {readProtocol} from './protocol-loader.mjs';
import {renderLaps} from './lap-ui.mjs';
const $=id=>document.getElementById(id);
let stages=[],busy=false,messages=[],loading='',visibleOnly=false;
const rowSignature=r=>[r.name,r.bib,r.place,r.time,r.points,r.preciseTime,r.lap??null];
const signature=st=>JSON.stringify([st.exchangeID||'',st.id||'',st.sex,st.group,st.day,st.distance,st.start,st.lapStage??null,st.rows.map(rowSignature)]);
function display(){
 if(!$('protocolView'))return;
 $('protocolFiles').disabled=busy;$('protocolVisibleOnly').disabled=busy;
 $('protocolClear').disabled=busy;
 $('protocolClear').hidden=!stages.length&&!messages.length;
 $('protocolStatus').textContent=busy?loading:messages.join('\n\n');
 if(busy){$('lapsCard').hidden=true;return}
 renderLaps(stages);
}
async function load(files){
 if(busy||!files.length)return;
 busy=true;loading='Читаем файлы локально…';display();
 const next=[],notes=[],seen=new Set(),onlyVisible=visibleOnly;let duplicates=0;
 try{
  for(const file of files){
   loading='Читаем '+file.name+'…';display();
   try{
    const r=await readProtocol(file,{visibleOnly:onlyVisible,onProgress:t=>{loading=t;display()}});
    if(!r.stages.length)throw Error(r.summaryOnlyUnsupported?'Это итоговая ведомость многоборья: отсечки не найдены. Загрузите отдельный протокол результатов.':'Таблицы результатов по дистанциям не найдены.'+(r.notice?' '+r.notice:''));
    let rows=0;for(const st of r.stages){const k=signature(st);if(seen.has(k)){duplicates++;continue}seen.add(k);next.push(st);rows+=st.rows.length}
    notes.push(file.name+': '+rows+' строк'+(r.notice?' · '+r.notice:'')+(r.unread?' · Не распознано строк: '+r.unread:'')+(r.ignored?' · Не поддержанные специальные этапы пропущены: '+r.ignored:''));
   }catch(e){notes.push(file.name+': '+String(e.message||e))}
  }
  if(duplicates)notes.push('Повторяющиеся разделы одного протокола не добавлены повторно: '+duplicates+'.');
  stages=next;messages=notes;
 }finally{busy=false;loading='';display()}
}
export function mountProtocol(){
 const picker=$('protocolFiles');if(!picker)return;
 $('protocolVisibleOnly').checked=visibleOnly;$('protocolVisibleOnly').onchange=e=>{visibleOnly=e.target.checked};
 picker.onchange=e=>{const files=[...e.target.files];e.target.value='';load(files)};
 $('protocolClear').onclick=()=>{if(busy)return;stages=[];messages=[];display()};
 display();
}
