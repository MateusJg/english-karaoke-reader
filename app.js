'use strict';
const $=id=>document.getElementById(id);
const isTouch=()=>matchMedia('(pointer: coarse)').matches;
const readyHint=()=>isTouch()?'Toca una palabra para traducirla. Pulsa Escuchar para leer.':'Un clic reproduce o pausa; doble clic abre el diccionario.';
$('theme').value=localStorage.getItem('ek_theme')||'auto';
function applyTheme(){document.documentElement.dataset.theme=$('theme').value;localStorage.setItem('ek_theme',$('theme').value)}
$('theme').onchange=applyTheme;applyTheme();

// Traducciones: copia en memoria del único diccionario IndexedDB.

const tooltip=document.createElement('div');
tooltip.id='translationTooltip';tooltip.className='translationTooltip';tooltip.hidden=true;tooltip.dataset.version='4.0.3';
tooltip.setAttribute('role','tooltip');document.body.append(tooltip);
let hoveredToken=null,hoverSerial=0,tooltipHideTimer=null,hoveredIndex=-1,showTimer=null;
function cancelShow(){clearTimeout(showTimer);showTimer=null}
function queueTooltip(el,i){hideTooltip();showTimer=setTimeout(()=>{showTimer=null;if(el.isConnected&&words[i])showTooltip(el,i)},450)}
function cancelTooltipHide(){clearTimeout(tooltipHideTimer);tooltipHideTimer=null}
function scheduleTooltipHide(){cancelShow();cancelTooltipHide();tooltipHideTimer=setTimeout(()=>hideTooltip(),550)}
tooltip.addEventListener('mouseenter',cancelTooltipHide);
tooltip.addEventListener('mouseleave',scheduleTooltipHide);
tooltip.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation()});
const normalize=w=>w.trim().toLowerCase().replace(/’/g,"'");
function knownMeaning(w){return saved[normalize(w)]||''}
function placeTooltip(el){
 if(tooltip.hidden||!el)return;
 const r=el.getBoundingClientRect();const t=tooltip.getBoundingClientRect();
 const left=Math.max(8,Math.min(window.innerWidth-t.width-8,r.left+r.width/2-t.width/2));
 const above=r.top-t.height-10;tooltip.style.left=left+'px';
 tooltip.style.top=(above>=8?above:Math.min(window.innerHeight-t.height-8,r.bottom+10))+'px';
}
function displayMeaning(i){return words[i]?knownMeaning(words[i].word):''}
function showTooltip(el,i){if(!el.isConnected||!words[i])return;cancelShow();cancelTooltipHide();hoveredToken=el;hoveredIndex=i;tooltip.textContent=displayMeaning(i)||words[i].word;tooltip.hidden=false;placeTooltip(el)}
function hideTooltip(){cancelShow();cancelTooltipHide();hoveredToken=null;hoveredIndex=-1;tooltip.hidden=true}
function updateMeaningPanel(word){$('meaning').value=knownMeaning(word);$('meaningSource').textContent=knownMeaning(word)?'Diccionario local':'Sin traducción: escribe el significado';}
window.addEventListener('scroll',()=>{if(hoveredToken)placeTooltip(hoveredToken)},true);
window.addEventListener('resize',()=>{if(hoveredToken)placeTooltip(hoveredToken)});
let text=localStorage.getItem('ek_text')||'', words=[],sentences=[],selected='',currentSentence=0,playing=false,runId=0,utterance=null,voices=[];
let selectedIndex=-1, selectionSerial=0, editingMeaning=false;
let clickTimer=null, pausedWordIndex=null, spokenWordIndex=null;
let saved=Object.create(null);
const speechSupported=('speechSynthesis' in window)&&('SpeechSynthesisUtterance' in window);
function tokenize(){words=[];sentences=[];const re=/\p{L}+(?:['’]\p{L}+)?|[^\p{L}]+/gu;let match,s=0;while((match=re.exec(text))!==null){if(/^\p{L}/u.test(match[0]))words.push({word:match[0],start:match.index,end:match.index+match[0].length,sentence:s});if(/[.!?]/.test(match[0]))s+= (match[0].match(/[.!?]+/g)||[]).length}const sr=/[^.!?]+(?:[.!?]+|$)/g;while((match=sr.exec(text))!==null){if(match[0].trim())sentences.push({start:match.index,end:match.index+match[0].length,text:match[0]})}if(!sentences.length)sentences=[{start:0,end:text.length,text}];words.forEach(w=>w.sentence=Math.max(0,sentences.findIndex(x=>w.start>=x.start&&w.start<x.end)))}
function render(){hideTooltip();selectedIndex=-1;selected='';selectionSerial++;editingMeaning=false;$('definition').hidden=true;$('wordHint').hidden=false;tokenize();const root=$('reader');root.replaceChildren();let pos=0;words.forEach((w,i)=>{root.append(document.createTextNode(text.slice(pos,w.start)));const span=document.createElement('span');span.className='token';span.textContent=w.word;span.tabIndex=0;span.dataset.i=i;span.addEventListener('mouseenter',()=>queueTooltip(span,i));span.addEventListener('mouseleave',scheduleTooltipHide);span.addEventListener('click',e=>{if(e.altKey||editingInline)return;if(isTouch()){showTooltip(span,i);selectWord(i);return;}clearTimeout(clickTimer);clickTimer=null;if(e.detail>1)return;clickTimer=setTimeout(()=>{clickTimer=null;if(!span.isConnected)return;if(playing){pauseAtWord(i)}else{playFromWord(i)}},500)});span.addEventListener('dblclick',e=>{if(e.altKey||editingInline||isTouch())return;e.preventDefault();clearTimeout(clickTimer);clickTimer=null;window.getSelection()?.removeAllRanges();hideTooltip();selectWord(i);const serial=selectionSerial;const field=$('meaning');field.focus({preventScroll:true});field.select();});span.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();span.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));}});span.addEventListener('focus',()=>{if(!span.matches(':hover'))showTooltip(span,i)});span.addEventListener('blur',scheduleTooltipHide);root.append(span);pos=w.end});root.append(document.createTextNode(text.slice(pos)));$('source').value=text;highlightSentence();}
function highlightSentence(){document.querySelectorAll('.token').forEach(el=>el.classList.toggle('sentence',words[+el.dataset.i].sentence===currentSentence))}
function highlightWord(i){document.querySelectorAll('.token.active').forEach(el=>el.classList.remove('active'));if(i<0)return;const el=document.querySelector(`.token[data-i="${i}"]`);if(el){el.classList.add('active');el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'})}}
function selectWord(i){const w=words[i];if(w){openWord(w.word);selectedIndex=i}}
function openWord(w){selectedIndex=-1;selected=normalize(w);editingMeaning=false;$('wordHint').hidden=true;$('definition').hidden=false;$('selectedWord').textContent=w;updateMeaningPanel(selected);$('saveWord').textContent='Guardar';if(!matchMedia('(pointer: coarse)').matches)$('meaning').focus()}
$('meaning').oninput=()=>{editingMeaning=true};
async function api(path,method='GET',data){return localAPI(path,method,data)}
async function reload(){saved=Object.assign(Object.create(null),await api('dictionary'));renderSaved();$('modelStatus').textContent='IndexedDB local · conectado';if(hoveredToken){tooltip.textContent=displayMeaning(hoveredIndex)||words[hoveredIndex].word;placeTooltip(hoveredToken)}}
async function operation(fn){try{await fn()}catch(e){alert(e.message)}}
function renderSaved(){const root=$('savedList');root.replaceChildren();const q=$('searchDict').value.toLowerCase();const all=Object.entries(saved).sort((a,b)=>a[0].localeCompare(b[0]));const entries=all.filter(([w,m])=>(w+' '+m).toLowerCase().includes(q));$('count').textContent=all.length+' palabras';for(const [w,m] of entries.slice(0,200)){const div=document.createElement('div');div.className='savedItem';const left=document.createElement('button');left.className='subtle';left.textContent=w+' — '+m;left.onclick=()=>openWord(w);const btn=document.createElement('button');btn.textContent='×';btn.title='Eliminar palabra';btn.onclick=()=>operation(async()=>{if(!confirm('¿Eliminar '+w+'?'))return;await api('word','DELETE',{word:w});await reload();if(selected===w)updateMeaningPanel(w)});div.append(left,btn);root.append(div)}if(entries.length>200)root.append(document.createTextNode('Primeros 200 resultados. Usa la búsqueda.'))}
$('searchDict').oninput=renderSaved;
function loadVoices(){if(!speechSupported)return;voices=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('en'));const select=$('voice'),old=select.value;select.replaceChildren();voices.forEach((v,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.textContent=v.name+' ('+v.lang+')';select.append(opt)});if(voices.length)select.value=voices.some((v,i)=>String(i)===old)?old:'0';else{const opt=document.createElement('option');opt.textContent='Voz predeterminada';opt.value='';select.append(opt)}}
function offsetKey(){return 'ek_sync_offset_v403:'+ (voices[Number($('voice').value)]?.voiceURI||'default')+':'+$('rate').value;}
function loadOffset(){const n=Number(localStorage.getItem(offsetKey())??0);$('syncOffset').value=Number.isFinite(n)?n:0;updateOffsetLabel();}
function updateOffsetLabel(){$('offsetValue').textContent=($('syncOffset').value>0?'+':'')+$('syncOffset').value+' ms';}
$('syncOffset').oninput=()=>{updateOffsetLabel();localStorage.setItem(offsetKey(),$('syncOffset').value);};
let karaokeTimer=null;
// Calibration is isolated by voice and speed, and survives sentence changes.
function calibrationKey(){return 'ek_timing_v403:'+offsetKey()}
function readCalibration(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function saveCalibration(key,data){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
function bounded(n,min,max,fallback){return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback}

function clearKaraoke(){clearTimeout(karaokeTimer);karaokeTimer=null;}
function stop(){clearKaraoke();clearTimeout(clickTimer);clickTimer=null;pausedWordIndex=null;spokenWordIndex=null;runId++;if(speechSupported)speechSynthesis.cancel();playing=false;$('play').textContent='▶ Escuchar';highlightWord(-1)}
function resetReading(){stop();currentSentence=0;highlightSentence();$('bar').style.width='0%';}
function speak(textToSay,onEnd,onBoundary,onStart){if(!speechSupported){$('status').textContent='Este navegador no admite lectura por voz. Usa Edge o Chrome.';return}const u=new SpeechSynthesisUtterance(textToSay);u.lang='en-US';u.rate=Number($('rate').value);const v=voices[Number($('voice').value)];if(v)u.voice=v;const speechRun=runId;u.onstart=()=>{if(speechRun===runId&&onStart)onStart()};u.onboundary=e=>{if(speechRun===runId&&(e.name==='word'||!e.name)&&onBoundary)onBoundary(e.charIndex,e.elapsedTime)};u.onend=()=>{if(speechRun===runId&&onEnd)onEnd()};u.onerror=e=>{if(speechRun===runId&&e.error!=='canceled'&&e.error!=='interrupted'){$('status').textContent='La voz no pudo reproducirse: '+e.error;stop()}};utterance=u;speechSynthesis.speak(u)}
function playFromWord(i){
 if(!speechSupported){$('status').textContent='La lectura en voz alta no está disponible en este navegador.';return}
 if(!words[i])return;
 currentSentence=words[i].sentence;
 playSentence(words[i].start);
}
function pauseAtWord(i){
 clearKaraoke();
 if(!words[i])return;
 // Cancelar la voz evita que continúe en segundo plano; el siguiente clic elige un nuevo inicio.
 runId++;if(speechSupported)speechSynthesis.cancel();playing=false;
 pausedWordIndex=i;spokenWordIndex=null;currentSentence=words[i].sentence;
 $('play').textContent='▶ Escuchar';$('status').textContent=isTouch()?'En pausa. Pulsa Escuchar para continuar.':'En pausa. Pulsa Escuchar o haz clic en una palabra.';
 highlightSentence();highlightWord(i);
 $('bar').style.width=(100*words[i].start/Math.max(1,text.length))+'%';
}
function playSentence(startAt=null){
 if(!speechSupported)return;
 stop();const token=runId;playing=true;$('play').textContent='Ⅱ Pausar';
 const s=sentences[currentSentence];if(!s){stop();return;}
 const start=Math.max(s.start,Math.min(startAt??s.start,s.end));
 const spokenText=text.slice(start,s.end);
 $('status').textContent='Reproduciendo oración '+(currentSentence+1)+' de '+sentences.length;
 highlightSentence();
 const localWords=words.map((w,i)=>({...w,i})).filter(w=>w.start>=start&&w.start<s.end);
 if(localWords.length){spokenWordIndex=localWords[0].i;}
 $('bar').style.width=(100*start/Math.max(1,text.length))+'%';
 let position=-1, anchor=0, anchorTime=0, lastBoundary=-1, startedAt=null;
 let requestAt=performance.now(), boundaryTime=null, boundaryScale=null;
 const key=calibrationKey(), calibration=readCalibration(key);
 const rate=Number($('rate').value)||0.7;
 // Conservative initial estimate; punctuation and syllables affect duration.
 const weights=localWords.map((w,n)=>{
  const syllables=Math.max(1,(w.word.toLowerCase().match(/[aeiouy]+/g)||[]).length);
  const gap=text.slice(w.end,localWords[n+1]?.start??s.end);
  return (Math.max(230,110+syllables*115+w.word.length*13)+(/[,:;]/.test(gap)?170:0)+(/[.!?]/.test(gap)?120:0))/rate;
 });
 const offsets=[0];weights.forEach(w=>offsets.push(offsets.at(-1)+w));
 let scale=bounded(calibration.scale,0.45,3.5,1.35);
 function showPosition(n){
  const w=localWords[n];if(!w||n===position)return;
  position=n;spokenWordIndex=w.i;highlightWord(w.i);
  $('bar').style.width=(100*w.start/Math.max(1,text.length))+'%';
 }
 function beginClock(real=false){
  const now=performance.now();
  if(real){calibration.latency=bounded(now-requestAt,0,3000,250);}
  if(startedAt===null||(real&&lastBoundary<0)){
   startedAt=anchorTime=now;anchor=0;showPosition(0);
  }
 }
 function scheduleFallback(){
  clearKaraoke();if(token!==runId||!playing||!localWords.length)return;
  const now=performance.now();
  // speaking may be true while the engine is still preparing audio.
  if(startedAt===null&&speechSynthesis.speaking&&!speechSynthesis.pending&&now-requestAt>=Math.max(350,bounded(calibration.latency,0,3000,500)))beginClock();
  if(startedAt!==null){
   const lead=Number($('syncOffset').value)||0;
   // Real word boundaries own the display. Only estimate after a prolonged gap.
   const silenceLimit=Math.max(1200,(weights[anchor]||500)*scale*2.2);
   if(lastBoundary<0||now-anchorTime>silenceLimit){
    const elapsed=now-anchorTime+lead;
    let n=anchor;
    while(n+1<localWords.length&&(offsets[n+1]-offsets[anchor])*scale<=elapsed)n++;
    // Never race to the final word before the audio has finished.
    if(n>position)showPosition(n);
   }
  }
  karaokeTimer=setTimeout(scheduleFallback,40);
 }
 function finishSentence(){
  if(token!==runId)return;
  clearKaraoke();
  if($('syncMode').value==='natural'&&startedAt!==null&&localWords.length>1){
   const duration=performance.now()-startedAt;
   const measured=duration/offsets.at(-1);
   if(measured>=0.45&&measured<=3.5){
    calibration.scale=bounded(scale*0.35+measured*0.65,0.45,3.5,scale);
    saveCalibration(key,calibration);
   }
  }
  if($('loop').checked){playSentence()}
  else if(currentSentence<sentences.length-1){currentSentence++;playSentence()}
  else{resetReading();$('bar').style.width='100%';$('status').textContent='Lectura finalizada.'}
 }
 if($('syncMode').value==='word'&&localWords.length){
  $('status').textContent='Modo sincronizado · oración '+(currentSentence+1)+' de '+sentences.length;
  function nextWord(n){
   if(token!==runId||!playing)return;
   if(n>=localWords.length){finishSentence();return;}
   const w=localWords[n];
   const end=localWords[n+1]?.start??s.end;
   const segment=text.slice(w.start,end).trim();
   showPosition(n);
   speak(segment,()=>{
    if(token!==runId||!playing)return;
    karaokeTimer=setTimeout(()=>nextWord(n+1),0);
   },null,null);
  }
  nextWord(0);return;
 }
 showPosition(0);
 requestAt=performance.now();
 speak(spokenText,finishSentence,(charIndex,elapsedTime)=>{
  if(token!==runId||!playing||!Number.isFinite(charIndex))return;
  const abs=start+charIndex;
  const n=localWords.findIndex(w=>abs>=w.start&&abs<w.end);
  if(n<0||n<=lastBoundary)return;
  beginClock();
  const now=performance.now();
  const eventTime=Number.isFinite(elapsedTime)&&elapsedTime>0?elapsedTime*1000:null;
  if(lastBoundary>=0&&n>anchor){
   const delta=eventTime!==null&&boundaryTime!==null&&eventTime>boundaryTime?eventTime-boundaryTime:now-anchorTime;
   const measured=delta/(offsets[n]-offsets[anchor]);
   if(measured>=0.45&&measured<=3.5){boundaryScale=boundaryScale===null?measured:0.65*boundaryScale+0.35*measured;scale=boundaryScale;}
  }
  lastBoundary=n;anchor=n;anchorTime=now;boundaryTime=eventTime;
  // Correct an estimated highlight even if it must move backwards.
  showPosition(n);
 },()=>{if(token===runId)beginClock(true)});
 if(token===runId&&playing)scheduleFallback();
}
$('play').onclick=()=>{if(!speechSupported||editingInline||!words.length)return;if(playing){pauseAtWord(spokenWordIndex??words.findIndex(w=>w.sentence===currentSentence))}else if(pausedWordIndex!==null){playFromWord(pausedWordIndex)}else playSentence()};$('stop').onclick=()=>{resetReading();$('status').textContent='Reproducción detenida.'};$('prev').onclick=()=>{currentSentence=Math.max(0,currentSentence-1);playSentence()};$('next').onclick=()=>{currentSentence=Math.min(sentences.length-1,currentSentence+1);playSentence()};function restartAtCurrent(){if(playing)playSentence(words[spokenWordIndex]?.start??null)}$('rate').onchange=()=>{loadOffset();restartAtCurrent()};$('voice').onchange=()=>{loadOffset();restartAtCurrent()};$('syncMode').onchange=restartAtCurrent;$('edit').onclick=()=>{const area=$('editorArea');area.hidden=!area.hidden;if(!area.hidden){$('source').value='';$('source').focus()}};$('apply').onclick=()=>{const val=$('source').value.trim();if(!val)return alert('Escribe un texto primero.');stop();text=val;currentSentence=0;localStorage.setItem('ek_text',text);render();$('editorArea').hidden=true;$('bar').style.width='0%'};$('saveWord').onclick=()=>operation(async()=>{const w=selected,m=$('meaning').value.trim();if(!w||!m)throw Error('Completa palabra y significado');await api('word','PUT',{word:w,meaning:m});await reload();if(selected===w){$('meaningSource').textContent='Traducción guardada';$('saveWord').textContent='✓ Guardada'}});$('speakWord').onclick=()=>{if(!selected||editingInline)return;const resume=playing?spokenWordIndex:pausedWordIndex;stop();pausedWordIndex=resume;speak(selected,()=>{},null)};$('readFromWord').onclick=()=>{if(!editingInline&&selectedIndex>=0)playFromWord(selectedIndex)};$('export').onclick=()=>{const lines=[['English','Español'],...Object.entries(saved)];const csv='\ufeff'+lines.map(row=>row.map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='diccionario_ingles.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
if(speechSupported){loadVoices();speechSynthesis.onvoiceschanged=()=>{loadVoices();loadOffset()}}else{$('play').disabled=true;$('speakWord').disabled=true}loadOffset();render();renderSaved();$('status').textContent=readyHint();

// Versión 1.5: importar documentos locales sin subirlos a ningún servidor.
const MAX_FILE_BYTES=12*1024*1024;
const MAX_TEXT_CHARS=25000;
const supportedExtensions=['txt','md','markdown','csv','tsv','json','html','htm','xml','srt','vtt','docx','odt','epub','pdf'];
function readableText(input){
 return input.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').replace(/[\t ]{2,}/g,' ').replace(/\n{3,}/g,'\n\n').trim();
}
function xmlText(xml,blockTags){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror'))throw Error('El documento contiene XML inválido.');
 const parts=[];
 const walk=node=>{
  if(node.nodeType===3){parts.push(node.nodeValue);return}
  if(node.nodeType!==1)return;
  const tag=node.localName.toLowerCase();
  if(['script','style','annotation','metadata'].includes(tag))return;
  if(tag==='tab')parts.push(' ');
  if(tag==='br'||tag==='line-break')parts.push('\n');
  for(const child of node.childNodes)walk(child);
  if(blockTags.includes(tag))parts.push('\n');
 };
 walk(doc.documentElement);return readableText(parts.join(''));
}
function htmlText(raw){
 const doc=new DOMParser().parseFromString(raw,'text/html');
 doc.querySelectorAll('script,style,noscript,svg,nav,footer').forEach(el=>el.remove());
 doc.querySelectorAll('br').forEach(el=>el.replaceWith('\n'));
 doc.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,blockquote,div').forEach(el=>el.append(document.createTextNode('\n')));
 return readableText(doc.body.textContent||'');
}
function jsonText(raw){
 const data=JSON.parse(raw);if(typeof data==='string')return data;
 const out=[];const walk=(v,depth)=>{
  if(depth>12)return;
  if(typeof v==='string')out.push(v);
  else if(Array.isArray(v))v.forEach(x=>walk(x,depth+1));
  else if(v&&typeof v==='object')Object.values(v).forEach(x=>walk(x,depth+1));
 };walk(data,0);return readableText(out.join('\n'));
}
function subtitleText(raw){return readableText(raw.replace(/^WEBVTT[^\n]*\n/,'').split('\n').filter(line=>!/^\s*(\d+|\d\d:\d\d|\d\d:\d\d:\d\d|NOTE|STYLE|REGION)\b/.test(line)).join('\n'))}
async function zipEntries(buffer){
 const bytes=new Uint8Array(buffer),dv=new DataView(buffer);let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){end=i;break}}
 if(end<0)throw Error('El archivo no es un documento ZIP válido.');
 const count=dv.getUint16(end+10,true),offset=dv.getUint32(end+16,true);let pos=offset;
 const entries=new Map();const decoder=new TextDecoder();
 for(let i=0;i<count;i++){
  if(pos+46>bytes.length||dv.getUint32(pos,true)!==0x02014b50)throw Error('Estructura de documento no reconocida.');
  const method=dv.getUint16(pos+10,true),size=dv.getUint32(pos+20,true),nameLen=dv.getUint16(pos+28,true),extra=dv.getUint16(pos+30,true),comment=dv.getUint16(pos+32,true),localOffset=dv.getUint32(pos+42,true);
  const name=decoder.decode(bytes.subarray(pos+46,pos+46+nameLen));
  entries.set(name,async()=>{
   if(size>5*1024*1024)throw Error('Una sección del documento es demasiado grande.');
   if(dv.getUint32(localOffset,true)!==0x04034b50)throw Error('Archivo comprimido dañado.');
   const start=localOffset+30+dv.getUint16(localOffset+26,true)+dv.getUint16(localOffset+28,true);
   const compressed=bytes.slice(start,start+size);
   if(method===0)return decoder.decode(compressed);
   if(method!==8||!('DecompressionStream' in window))throw Error('Este navegador no admite la descompresión necesaria. Prueba Edge o Chrome actualizado.');
   const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
   return decoder.decode(await new Response(stream).arrayBuffer());
  });
  pos+=46+nameLen+extra+comment;
 }
 return entries;
}
async function extractFile(file){
 const ext=file.name.split('.').pop().toLowerCase();
 if(!supportedExtensions.includes(ext))throw Error('Formato no compatible. Usa TXT, MD, CSV, JSON, HTML, XML, SRT, VTT, DOCX, ODT, EPUB o PDF.');
 if(file.size>MAX_FILE_BYTES)throw Error('El archivo supera el límite de 12 MB.');
 if(ext==='pdf')return extractPdfText(await file.arrayBuffer());
 if(['docx','odt','epub'].includes(ext)){
  const entries=await zipEntries(await file.arrayBuffer());
  if(ext==='docx'){
   const read=entries.get('word/document.xml');if(!read)throw Error('No se encontró el texto del DOCX.');
   return xmlText(await read(),['p','tr']);
  }
  if(ext==='odt'){
   const read=entries.get('content.xml');if(!read)throw Error('No se encontró el texto del ODT.');
   return xmlText(await read(),['p','h','table-row']);
  }
  const sections=[...entries.keys()].filter(name=>/\.(xhtml|html|htm)$/i.test(name)&&!name.startsWith('__MACOSX/')).sort();
  if(!sections.length)throw Error('No se encontraron capítulos en el EPUB.');
  const content=[];for(const name of sections.slice(0,80))content.push(htmlText(await entries.get(name)()));
  return readableText(content.join('\n\n'));
 }
 const raw=await file.text();
 if(['html','htm'].includes(ext))return htmlText(raw);
 if(ext==='xml')return xmlText(raw,['p','paragraph','item','entry']);
 if(ext==='json')return jsonText(raw);
 if(['srt','vtt'].includes(ext))return subtitleText(raw);
 return readableText(raw);
}
function importText(value,name){
 if(editingInline)return;
 const cleaned=readableText(value);
 if(!cleaned)throw Error('El archivo no contiene texto legible.');
 const clipped=cleaned.length>MAX_TEXT_CHARS;
 stop();text=cleaned.slice(0,MAX_TEXT_CHARS);currentSentence=0;
 try{localStorage.setItem('ek_text',text)}catch{ /* lectura disponible aunque el almacenamiento esté lleno */ }
 render();$('bar').style.width='0%';$('editorArea').hidden=true;
 $('documentInfo').hidden=false;
 $('documentInfo').textContent='📄 '+name+(clipped?' · Texto limitado a 25.000 caracteres para mantener una lectura fluida.':'');
 $('status').textContent='Documento cargado. Pulsa Escuchar para comenzar desde el principio.';
}
$('loadFile').onclick=()=>$('fileInput').click();
$('fileInput').addEventListener('change',async event=>{
 const file=event.target.files?.[0];if(!file)return;
 $('status').textContent='Leyendo '+file.name+'…';
 try{importText(await extractFile(file),file.name)}catch(err){$('status').textContent='No se pudo cargar el archivo.';alert(err.message)}
 event.target.value='';
});
$('pasteClipboard').onclick=async()=>{
 try{const value=await navigator.clipboard.readText();$('source').value=value;$('source').focus()}
 catch{$('source').focus();$('status').textContent='Presiona Ctrl + V dentro del cuadro para pegar el texto.'}
};
// La opción Aplicar texto sigue siendo válida para textos pegados o escritos.

$('apply').onclick=()=>{const val=$('source').value.trim();if(!val)return alert('Escribe o pega un texto primero.');
 importText(val,'Texto pegado');};

// Edición explícita mediante el botón Editar texto.
let editingInline=false;
const readerEl=$('reader');
const editDisabled=new Map();
function setEditControls(active){
 const button=$('editText');
 button.textContent=active?'✓ Aplicar cambios':'✎ Editar texto';
 button.setAttribute('aria-pressed',String(active));
 button.classList.toggle('primary',active);
 button.classList.toggle('subtle',!active);
 if(active){
  for(const id of ['edit','loadFile','fileInput','apply','pasteClipboard','prev','play','stop','next','rate','voice','syncMode','syncOffset','loop','speakWord','readFromWord']){
   const el=$(id);editDisabled.set(el,el.disabled);el.disabled=true;
  }
 }else{for(const [el,disabled] of editDisabled)el.disabled=disabled;editDisabled.clear();}
}
function beginInlineEdit(){
 if(editingInline)return;
 stop();hideTooltip();editingInline=true;
 $('editorArea').hidden=true;
 readerEl.replaceChildren(document.createTextNode(text));
 readerEl.contentEditable='plaintext-only';readerEl.classList.add('inlineEditing');
 setEditControls(true);
 $('status').textContent='Modo edición: modifica el texto y pulsa Aplicar cambios para volver a la lectura.';
 readerEl.focus();
}
function finishInlineEdit(){
 if(!editingInline)return;
 const next=readerEl.innerText.replace(/\r/g,'').trim();
 if(!next){alert('El texto está vacío. Escribe o pega contenido antes de aplicar.');readerEl.focus();return;}
 if(next.length>MAX_TEXT_CHARS){alert('Máximo 25.000 caracteres.');readerEl.focus();return;}
 stop();readerEl.blur();window.getSelection()?.removeAllRanges();text=next;editingInline=false;readerEl.contentEditable='false';readerEl.classList.remove('inlineEditing');
 currentSentence=0;
 try{localStorage.setItem('ek_text',text)}catch{}
 setEditControls(false);render();resetReading();$('status').textContent='Cambios aplicados. Pulsa Escuchar para leer desde el principio.';
}
$('editText').onclick=()=>{if(editingInline)finishInlineEdit();else beginInlineEdit();};
// PDF local: extractor ligero de flujos de texto (no OCR). Admite flujos FlateDecode,
// fuentes de codificación estándar y cadenas PDF literales/hexadecimales.
async function extractPdfText(buffer){
 const bytes=new Uint8Array(buffer),latin=new TextDecoder('latin1').decode(bytes);
 if(!latin.startsWith('%PDF-'))throw Error('No parece ser un archivo PDF válido.');
 const chunks=[];const streamRe=/\bstream\r?\n/g;let m;
 while((m=streamRe.exec(latin))!==null){
  const end=latin.indexOf('endstream',m.index);if(end<0)break;
  let endPos=end;while(endPos>m.index&&[10,13].includes(bytes[endPos-1]))endPos--;
  const prefix=latin.slice(Math.max(0,m.index-600),m.index);
  let data=bytes.slice(streamRe.lastIndex,endPos);
  if(/\/FlateDecode\b/.test(prefix)){
   if(typeof DecompressionStream==='undefined')continue;
   try{data=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}catch{continue}
  }else if(/\/Filter\s*\//.test(prefix))continue;
  const raw=new TextDecoder('latin1').decode(data);
  if(!/\bBT\b/.test(raw)){streamRe.lastIndex=end+9;continue}
  const blocks=raw.match(/\bBT\b[\s\S]*?\bET\b/g)||[];
  for(const block of blocks){
   const parts=[];const expr=/\((?:\\.|[^\\)])*\)|<[0-9a-fA-F\s]+>/g;let token;
   while((token=expr.exec(block))!==null){let v=token[0];
    if(v.startsWith('('))v=v.slice(1,-1).replace(/\\([()\\])/g,'$1').replace(/\\n/g,'\n').replace(/\\r/g,'\n').replace(/\\([0-7]{1,3})/g,(_,o)=>String.fromCharCode(parseInt(o,8)));
    else{const hex=v.slice(1,-1).replace(/\s/g,'');const nums=hex.match(/.{2}/g)||[];const arr=new Uint8Array(nums.map(x=>parseInt(x,16)));v=hex.startsWith('FEFF')?new TextDecoder('utf-16be').decode(arr.slice(2)):new TextDecoder('latin1').decode(arr)}
    if(v.trim())parts.push(v)
   }
   if(parts.length)chunks.push(parts.join(''));
  }
  streamRe.lastIndex=end+9;
 }
 const result=readableText(chunks.join('\n'));
 if(!result||result.replace(/[^a-zA-Z]/g,'').length<10)throw Error('No se pudo extraer texto de este PDF. Puede ser escaneado, usar fuentes codificadas o necesitar un lector PDF avanzado. Convierte el PDF a TXT o DOCX para leerlo.');
 return result;
}

async function initialize(){try{await reload();const old=JSON.parse(localStorage.getItem('ek_vocab')||'{}');if(Object.keys(old).length&&!localStorage.getItem('ek_migrated_v3')){if(confirm('¿Importar tu vocabulario anterior al diccionario IndexedDB?')){await api('import','POST',{entries:old});await reload();localStorage.setItem('ek_migrated_v3','1')}}}catch(e){$('modelStatus').textContent='Error IndexedDB: '+e.message}}
$('migrate').onclick=()=>alert('En la versión 3.0.4 exporta una copia JSON y luego impórtala aquí.');
$('importDict').onchange=e=>operation(async()=>{const f=e.target.files[0];if(!f)return;await api('csv','POST',{csv:await f.text()});await reload();e.target.value=''});
$('backup').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,entries:saved},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='diccionario_backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)};
$('restore').onchange=e=>operation(async()=>{const f=e.target.files[0];if(!f)return;const mode=$('importMode').value;if(mode==='replace'&&!confirm('¿Reemplazar todo el diccionario con esta copia?'))return;await api('restore','POST',{...JSON.parse(await f.text()),mode});await reload();e.target.value=''});
initialize();
