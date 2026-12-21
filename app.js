"use strict";
const api=OpenOEE,$=id=>document.getElementById(id),storageKey="openoee.records.v2",settingsKey="openoee.settings.v2";
const fmt=n=>n===null?"—":Number(n).toLocaleString("en-US",{maximumFractionDigits:1});
const pct=n=>n===null?"—":(n*100).toFixed(2)+"%";
const form=$("record-form"),dialog=$("editor");let own=[],mode="demo",editing=null,page=1,target=85,storageError="";
try{
  const raw=localStorage.getItem(storageKey);
  if(raw){const records=JSON.parse(raw);if(!Array.isArray(records))throw Error("Invalid local data.");own=api.merge([],records).records;mode="own";}
  const s=Number(localStorage.getItem(settingsKey)??85);if(Number.isFinite(s)&&s>=0&&s<=100)target=s;
}catch(e){storageError="Local storage could not be read. Existing saved data will not be overwritten in this session.";}
$("target").value=target;
const make=(tag,cls="",txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
const list=()=>mode==="demo"?api.demo():own;
const filters=()=>({line:$("line-filter").value,from:$("from").value,to:$("to").value});
const selected=()=>api.filter(list(),filters());
const searched=()=>api.filter(selected(),{query:$("query").value});
const sorted=rows=>[...rows].sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name)||a.shift.localeCompare(b.shift));
const say=s=>{$("status").textContent=s;};
function persist(){
  if(storageError)return false;
  try{localStorage.setItem(storageKey,JSON.stringify(own.map(r=>Object.fromEntries(api.fields.map(k=>[k,r[k]])))));return true;}
  catch(e){storageError="Local storage unavailable. Export your records before closing this page.";return false;}
}
function progress(value){const el=make("div","progress"),bar=make("span");bar.style.width=Math.min(100,Math.max(0,(value??0)*100))+"%";el.append(bar);return el;}
function renderLines(){
  const sel=$("line-filter"),prior=sel.value,names=[...new Set(list().map(r=>r.name))].sort();
  sel.replaceChildren(new Option("All equipment",""),...names.map(n=>new Option(n,n)));
  sel.value=names.includes(prior)?prior:"";
}
function renderKpis(a){
  const entries=[["Overall OEE",a.oee,a.oee===null?"No valid records":((a.oee*100-target)>=0?"+":"")+(a.oee*100-target).toFixed(2)+" pp vs target"],["Availability",a.availability,fmt(a.runtime/60)+" running min"],["Performance",a.performance,fmt(a.ideal/60)+" ideal min"],["Quality*",a.quality,fmt(a.good)+" good units · "+pct(a.yield)+" yield"]];
  $("kpis").replaceChildren();
  entries.forEach(([label,value,sub],i)=>{const card=make("div","kpi"+(i===0?" main":""));card.append(make("div","kpi-title",label),make("div","value",pct(value)),progress(value),make("div","kpi-sub",sub));$("kpis").append(card);});
}
function empty(parent,message){parent.replaceChildren(make("div","empty",message));}
function renderChart(rows){
 const parent=$("trend"),groups=new Map();
 rows.forEach(r=>{if(!groups.has(r.date))groups.set(r.date,[]);groups.get(r.date).push(r);});
 const data=[...groups.keys()].sort().map(date=>({date,oee:api.aggregate(groups.get(date)).oee})).filter(x=>x.oee!==null).slice(-14);
 if(!data.length){empty(parent,"No valid daily records in this period.");$("trend-summary").textContent="";return;}
 const chart=make("div","chart"),grid=make("div","chart-grid");for(const v of [0,25,50,75,100]){const ln=make("div","gridline");ln.style.bottom=v+"%";ln.append(make("span","",v+"%"));grid.append(ln);}
 const tgt=make("div","target-line");tgt.style.bottom=target+"%";grid.append(tgt);chart.append(grid);
 const cols=make("div","columns");data.forEach((r,i)=>{const col=make("div","column"+(r.oee*100<target?" low":"")),bar=make("div","col-fill");bar.style.height=Math.min(100,r.oee*100)+"%";col.title=r.date+" · "+pct(r.oee);col.setAttribute("aria-label",r.date+": "+pct(r.oee));col.append(bar);if(data.length<=8||i%2===0||i===data.length-1)col.append(make("span","x-label",r.date.slice(5)));cols.append(col);});chart.append(cols);parent.replaceChildren(chart);
 const low=Math.min(...data.map(r=>r.oee)),high=Math.max(...data.map(r=>r.oee));$("trend-summary").textContent="Showing "+data.length+" latest valid day(s) · Range "+pct(low)+"–"+pct(high)+".";
}
function renderLosses(a){
 const p=$("losses");if(!a.valid){empty(p,"No valid planned production time.");return;}
 p.replaceChildren();const items=[["Fully productive",a.productive,"productive"],["Availability loss",a.losses.availability,"loss-a"],["Performance loss",a.losses.performance,"loss-p"],["Quality loss",a.losses.quality,"loss-q"]];
 const stack=make("div","loss-stack");for(const [label,sec,cls] of items){let segment=make("div",cls);segment.style.width=(sec/a.planned*100)+"%";segment.title=label+": "+fmt(sec/60)+" min";stack.append(segment);}p.append(stack);
 items.forEach(([label,sec,cls])=>{const line=make("div","loss-item");line.append(make("span","swatch "+cls),make("span","loss-title",label),make("b","",fmt(sec/60)));p.append(line);});
 const row=make("div","loss-total");row.append(make("span","","Total planned machine-minutes"),make("b","",fmt(a.planned/60)));p.append(row);
}
function noRow(parent,span,msg){const tr=make("tr"),td=make("td","empty",msg);td.colSpan=span;tr.append(td);parent.append(tr);}
function renderEquipment(rows){
 const body=$("equipment-body");body.replaceChildren();const groups=new Map();for(const r of rows){if(!groups.has(r.name))groups.set(r.name,[]);groups.get(r.name).push(r);}
 $("equipment-count").textContent=groups.size+" EQUIPMENT";
 if(!groups.size){noRow(body,7,"No equipment in this view.");return;}
 [...groups.keys()].sort().forEach(name=>{const a=api.aggregate(groups.get(name)),tr=make("tr"),o=make("td"),wrap=make("div","equipment-oee");wrap.append(make("b","",pct(a.oee)),progress(a.oee));o.append(wrap);tr.append(make("td","",name),o);for(const v of [pct(a.availability),pct(a.performance),pct(a.quality),fmt(a.good),String(a.flagged)])tr.append(make("td","",v));body.append(tr);});
}
function renderRecords(){
 const rows=sorted(searched()),body=$("record-body"),size=12,pages=Math.max(1,Math.ceil(rows.length/size));page=Math.max(1,Math.min(page,pages));
 body.replaceChildren();$("record-count").textContent=rows.length+" record(s)";
 if(!rows.length)noRow(body,7,"No shift records. Add a record or import a CSV.");
 for(const r of rows.slice((page-1)*size,page*size)){
  const tr=make("tr"),equipment=make("td"),status=make("td"),actions=make("td");equipment.append(make("b","",r.name),make("span","sub",r.product));status.append(make("span","data-status"+(r.flagged?" flag":""),r.flagged?"Review rate":"Valid"));
  if(mode==="own"){
   const edit=make("button","secondary","Edit"),del=make("button","delete","Delete");edit.onclick=()=>openEditor(r);del.onclick=()=>{if(!window.confirm("Remove this shift record?"))return;own=own.filter(x=>api.key(x)!==api.key(r));const saved=persist();render();say(saved?"Record removed.":"Removed in this session only; export to keep changes.");};actions.append(edit,del);
  }else actions.append(make("span","muted","Demo"));
  tr.append(make("td","",r.date),equipment,make("td","",r.shift),make("td","",fmt(r.planned)),make("td","",pct(r.oee)),status,actions);body.append(tr);
 }
 const p=$("pagination");p.replaceChildren();const prev=make("button","secondary","Previous"),next=make("button","secondary","Next");prev.disabled=page<=1;next.disabled=page>=pages;prev.onclick=()=>{page--;renderRecords();};next.onclick=()=>{page++;renderRecords();};p.append(prev,make("span","muted","Page "+page+" of "+pages),next);
}
function render(){
 renderLines();const rows=selected();
 let a;
 try{a=api.aggregate(rows);}catch(e){a=api.aggregate([]);$("notice").textContent=e.message;$("notice").hidden=false;renderKpis(a);empty($("trend"),"Aggregate unavailable.");empty($("losses"),"Aggregate unavailable.");$("equipment-body").replaceChildren();renderRecords();return;}
 const msg=[];if(mode==="demo")msg.push("Synthetic demonstration data. Switch to your workspace to add or import real records.");
 if(storageError)msg.push(storageError);
 if(a.flagged)msg.push(a.flagged+" record(s) have performance above 100% and are excluded from the overview. Review their ideal cycle or counts.");
 if($("from").value&&$("to").value&&$("from").value>$("to").value)msg.push("Start date is later than end date.");
 $("notice").textContent=msg.join(" ");$("notice").hidden=!msg.length;
 $("scope").textContent=a.valid+" valid of "+a.records+" selected";
 $("mode-label").textContent=mode==="demo"?"DEMO WORKSPACE":"MY WORKSPACE";$("mode-toggle").textContent=mode==="demo"?"Open my workspace":"View demo";
 $("import").disabled=mode==="demo";
 renderKpis(a);renderChart(rows);renderLosses(a);renderEquipment(rows);renderRecords();
}
function switchMode(next){
 mode=next;page=1;$("line-filter").value="";$("from").value="";$("to").value="";$("query").value="";say("");render();
}
function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function openEditor(r=null){
 if(mode==="demo")switchMode("own");editing=r?api.key(r):null;form.reset();$("editor-title").textContent=r?"Edit shift record":"Add shift record";
 const defaults={name:"",date:localDate(),shift:"Day",product:"",planned:480,stop:0,cycle:"",total:"",good:""};
 api.fields.forEach(k=>form.elements[k].value=r?r[k]:defaults[k]);$("form-error").hidden=true;preview();dialog.showModal();
}
function readForm(){return api.calculate(Object.fromEntries(new FormData(form)));}
function preview(){try{const r=readForm();$("editor-preview").textContent="Preview: OEE "+pct(r.oee)+" · Availability "+pct(r.availability)+" · Performance "+pct(r.performance)+" · Quality "+pct(r.quality)+(r.flagged?" · Check ideal cycle: performance exceeds 100%.":"");}catch(e){$("editor-preview").textContent="Enter valid inputs to preview OEE.";} }
form.addEventListener("input",preview);form.addEventListener("submit",e=>{e.preventDefault();try{
 const r=readForm(),rest=own.filter(x=>api.key(x)!==editing),k=api.key(r);
 if(rest.some(x=>api.key(x)===k))throw Error("A record with this equipment, date, period and product already exists.");
 if(rest.length>=10000)throw Error("Workspace limit is 10,000 records.");
 own=[...rest,r];const saved=persist();dialog.close();page=1;render();say(saved?"Record saved locally.":"Record saved for this session only; export it to avoid losing data.");
 }catch(err){$("form-error").textContent=err.message;$("form-error").hidden=false;}
});
$("new-record").onclick=()=>openEditor();$("close-editor").onclick=$("cancel").onclick=()=>dialog.close();
$("mode-toggle").onclick=()=>switchMode(mode==="demo"?"own":"demo");
for(const id of ["line-filter","from","to"])$(id).addEventListener("change",()=>{page=1;render();});
$("query").addEventListener("input",()=>{page=1;renderRecords();});
$("reset").onclick=()=>{$("line-filter").value="";$("from").value="";$("to").value="";$("query").value="";page=1;render();};
$("target").addEventListener("change",()=>{const val=$("target").valueAsNumber;if(Number.isFinite(val)&&val>=0&&val<=100){target=val;try{localStorage.setItem(settingsKey,String(target));}catch(e){}render();}else $("target").value=target;});
function download(filename,text){const b=new Blob([text],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(b),a=make("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("template").onclick=()=>download("openoee-template.csv",api.fields.join(",")+"\r\n");
$("export").onclick=()=>{const rows=searched();if(!rows.length){say("No records to export.");return;}download("openoee-"+mode+"-records.csv",api.toCSV(rows));say(rows.length+" record(s) exported.");};
$("import").onclick=()=>$("file").click();
$("file").addEventListener("change",async()=>{const f=$("file").files[0];if(!f)return;try{if(mode!=="own")throw Error("Switch to your workspace first.");if(f.size>5*1024*1024)throw Error("Import limit is 5 MB.");const data=api.parseCSV(await f.text());if(data.length>10000)throw Error("Import up to 10,000 rows at a time.");const merged=api.merge(own,data);if(merged.records.length>10000)throw Error("Workspace limit is 10,000 records. Export and remove old records first.");own=merged.records;const saved=persist();page=1;render();say(merged.added+" added, "+merged.duplicates+" exact duplicates skipped."+(saved?"":" Export to preserve changes."));}catch(e){say("Import failed: "+e.message);}finally{$("file").value="";}});
document.querySelectorAll(".sidebar nav a").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".sidebar nav a").forEach(x=>x.classList.toggle("active",x===a));}));
render();
