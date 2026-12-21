/* OpenOEE — independent OEE engine, no browser or external dependencies. */
(function(root){
  "use strict";
  const fields=["name","date","shift","product","planned","stop","cycle","total","good"];
  const legacy=["name","date","planned","stop","cycle","total","good"];
  const sum=(rows,fn)=>rows.reduce((n,r)=>n+fn(r),0);
  const ratio=(a,b)=>b===0?null:a/b;
  const clean=(value,label)=>{
    let s=String(value??"").trim();
    if(!s||s.length>120||/[\u0000-\u001f\u007f]/.test(s)||/^[=+\-@]/.test(s))throw Error(label+" must be 1–120 characters and cannot start with =, +, - or @.");
    return s;
  };
  function calculate(input){
    const r={name:clean(input.name,"Equipment"),date:String(input.date??""),shift:clean(input.shift??"Shift 1","Period"),product:clean(input.product??"Unspecified","Product")};
    if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)throw Error("Enter a valid date.");
    for(const k of ["planned","stop","cycle","total","good"]){
      const val=String(input[k]??"").trim();
      if(!val||!/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(val))throw Error("Enter valid non-negative numbers.");
      r[k]=Number(val);
      if(!Number.isFinite(r[k])||r[k]<0)throw Error("Enter finite non-negative numbers.");
    }
    if(r.planned<=0||r.cycle<=0)throw Error("Planned time and ideal cycle time must be greater than zero.");
    if(r.stop>r.planned)throw Error("Downtime cannot exceed planned production time.");
    if(!Number.isSafeInteger(r.total)||!Number.isSafeInteger(r.good))throw Error("Unit counts must be whole numbers.");
    if(r.good>r.total)throw Error("Good units cannot exceed total units.");
    const plannedSec=r.planned*60,runtimeSec=(r.planned-r.stop)*60,idealTotal=r.cycle*r.total,idealGood=r.cycle*r.good;
    if(![plannedSec,runtimeSec,idealTotal,idealGood].every(Number.isFinite))throw Error("Values exceed the supported range.");
    if(runtimeSec===0&&r.total>0)throw Error("Output requires nonzero runtime.");
    const availability=runtimeSec/plannedSec,performance=ratio(idealTotal,runtimeSec),quality=ratio(r.good,r.total),oee=idealGood/plannedSec;
    if(![availability,oee,performance??0,quality??0].every(Number.isFinite))throw Error("Values exceed the supported range.");
    const flagged=performance!==null&&performance>1+1e-9;
    return {...r,plannedSec,runtimeSec,idealTotal,idealGood,reject:r.total-r.good,availability,performance,quality,oee,flagged};
  }
  function key(r){return JSON.stringify([r.name.toLowerCase(),r.date,r.shift.toLowerCase(),r.product.toLowerCase()]);}
  function aggregate(input){
    const records=input.map(calculate),valid=records.filter(r=>!r.flagged),flagged=records.length-valid.length;
    const planned=sum(valid,r=>r.plannedSec),runtime=sum(valid,r=>r.runtimeSec),ideal=sum(valid,r=>r.idealTotal),productive=sum(valid,r=>r.idealGood),total=sum(valid,r=>r.total),good=sum(valid,r=>r.good);
    if(![planned,runtime,ideal,productive,total,good].every(Number.isFinite)||!Number.isSafeInteger(total)||!Number.isSafeInteger(good))throw Error("Aggregate exceeds the supported range.");
    return {records:records.length,valid:valid.length,flagged,planned,runtime,ideal,productive,total,good,reject:total-good,
      availability:ratio(runtime,planned),performance:ratio(ideal,runtime),quality:ratio(productive,ideal),yield:ratio(good,total),oee:ratio(productive,planned),
      losses:{availability:Math.max(0,planned-runtime),performance:Math.max(0,runtime-ideal),quality:Math.max(0,ideal-productive)}};
  }
  function parseCSV(csv){
    let rows=[],row=[],field="",state="start";
    const str=String(csv).replace(/^\uFEFF/,"");
    const endField=()=>{row.push(field);field="";state="start";};
    const endRow=()=>{endField();if(row.some(v=>v.trim()!==""))rows.push(row);row=[];};
    for(let i=0;i<str.length;i++){
      const c=str[i];
      if(state==="quoted"){if(c==='"'){if(str[i+1]==='"'){field+='"';i++;}else state="after";}else field+=c;continue;}
      if(c==="," ){endField();continue;}
      if(c==="\n"||c==="\r"){if(c==="\r"&&str[i+1]==="\n")i++;endRow();continue;}
      if(state==="after")throw Error("Unexpected character after quoted CSV field.");
      if(c==='"'){if(state!=="start")throw Error("Unexpected quote in CSV field.");state="quoted";continue;}
      field+=c;state="plain";
    }
    if(state==="quoted")throw Error("Unclosed quoted CSV field.");
    endRow();if(!rows.length)throw Error("CSV is empty.");
    const header=rows.shift().map(x=>x.trim());const current=header.join(",")===fields.join(","),old=header.join(",")===legacy.join(",");
    if(!current&&!old)throw Error("Use the provided CSV template (or OpenOEE v0.1 CSV).");
    const result=rows.map((row,i)=>{
      if(row.length!==header.length)throw Error("Wrong number of columns on data row "+(i+1)+".");
      try{return calculate(Object.fromEntries(header.map((k,j)=>[k,row[j]])));}catch(e){throw Error("Data row "+(i+1)+": "+e.message);}
    });
    if(!result.length)throw Error("CSV contains no data rows.");
    return result;
  }
  function toCSV(rows){
    const quote=v=>'"'+String(v).replace(/"/g,'""')+'"';
    return [fields.join(","),...rows.map(calculate).map(r=>fields.map(k=>quote(r[k])).join(","))].join("\r\n");
  }
  function merge(existing,incoming){
    const map=new Map(existing.map(calculate).map(r=>[key(r),r]));let added=0,duplicates=0;
    for(const record of incoming){
      const r=calculate(record),k=key(r),old=map.get(k);
      if(old){
        if(fields.every(f=>old[f]===r[f])){duplicates++;continue;}
        throw Error("Conflicting record: "+r.name+" / "+r.date+" / "+r.shift+" / "+r.product+". Edit or remove the existing record before importing.");
      }
      map.set(k,r);added++;
    }
    return {records:Array.from(map.values()),added,duplicates};
  }
  function filter(rows,{line="",from="",to="",query=""}={}){
    const q=query.trim().toLowerCase();
    return rows.filter(r=>(!line||r.name===line)&&(!from||r.date>=from)&&(!to||r.date<=to)&&(!q||[r.name,r.shift,r.product,r.date].some(v=>v.toLowerCase().includes(q))));
  }
  function demo(){
    const data=[];
    for(let d=1;d<=7;d++)for(const [i,name] of ["Assembly 01","Packaging 02","Processing 03"].entries()){
      const planned=480,stop=18+((d*13+i*19)%74),cycle=[4,2.5,6][i],eff=.78+((d*7+i*9)%18)/100;
      const total=Math.floor((planned-stop)*60/cycle*eff),good=Math.floor(total*(.94+((d+i*3)%6)/100));
      data.push(calculate({name,date:"2026-01-"+String(d).padStart(2,"0"),shift:"Day",product:["Module A","Pack B","Part C"][i],planned,stop,cycle,total,good}));
    }
    return data;
  }
  const api={fields,calculate,aggregate,key,parseCSV,toCSV,merge,filter,demo};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.OpenOEE=api;
})(typeof globalThis!=="undefined"?globalThis:this);
