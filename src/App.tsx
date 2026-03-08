import { useState, useMemo } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────
const AIRLINES = ["easyJet","Ryanair","TUI"];
const AIRLINE_COLOURS = {
  easyJet:{ bg:"#FF6600", text:"#fff" },
  Ryanair:{ bg:"#003580", text:"#fff" },
  TUI:    { bg:"#00205B", text:"#fff" },
};
const DEFAULT_BASE_KPI = {
  easyJet:{ core:120, gifts:20, seal:45 },
  Ryanair:{ core:120, gifts:20, seal:45 },
};
const DEFAULT_TUI_STANDARDS = [
  {id:"738MAX_MH", label:"738 MAX M.H", colour:"#e91e8c", core:150, gifts:30, seal:60},
  {id:"738MAX",    label:"738 MAX",     colour:"#ff9800", core:120, gifts:25, seal:50},
  {id:"788_LH",    label:"788 L.H",     colour:"#4caf50", core:180, gifts:35, seal:70},
  {id:"789_LH",    label:"789 L.H",     colour:"#2196f3", core:180, gifts:35, seal:70},
  {id:"788_ULH",   label:"788 U.L.H",   colour:"#9c27b0", core:210, gifts:40, seal:80},
  {id:"738MAX_LH", label:"738 MAX L.H", colour:"#f44336", core:150, gifts:30, seal:60},
];
const BY_ROAD_OPTIONS = ["None","By Road Leeds","By Road Liverpool","By Road Manchester"];
const SHIFT_TYPES = {
  early:  {label:"Early",  start:"06:00", end:"13:30", order:0, colour:"#d4820a"},
  late:   {label:"Late",   start:"13:30", end:"22:00", order:1, colour:"#1e8a4c"},
  nights: {label:"Nights", start:"21:00", end:"06:30", order:2, colour:"#7c3aed"},
};
const DEFAULT_CONTRACT_TYPES = {
  standard: {label:"Standard (8.5h)", shiftMins:510, targetMins:450},
  legacy:   {label:"Legacy (8h)",     shiftMins:480, targetMins:420},
  extended: {label:"Extended (10h)",  shiftMins:600, targetMins:540},
};
// Mutable alias — components use the state version; this is the fallback
let CONTRACT_TYPES = DEFAULT_CONTRACT_TYPES;

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
const uid     = () => Math.random().toString(36).slice(2,9);
const fmt     = (m) => `${Math.floor(m/60)}h ${String(m%60).padStart(2,"0")}m`;
const toMins  = (t) => { const [h,m]=(t||"00:00").split(":").map(Number); return h*60+(m||0); };
const dateKey = (d) => d.toISOString().slice(0,10);
const addDays = (d,n) => { const r=new Date(d); r.setDate(r.getDate()+n); return r; };
const fmtPackDay  = (d) => d.toLocaleDateString("en-GB",{weekday:"long"});
const fmtPackDate = (d) => d.toLocaleDateString("en-GB",{weekday:"long",day:"2-digit",month:"short",year:"numeric"});
const fmtDepDay   = (d) => addDays(d,1).toLocaleDateString("en-GB",{weekday:"long"});
const fmtDepDate  = (d) => addDays(d,1).toLocaleDateString("en-GB",{weekday:"short",day:"2-digit",month:"short",year:"numeric"});
const fmtDepShort = (d) => addDays(d,1).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"});

const isRoadDeadline = (f) => f.byRoad==="By Road Leeds"||f.byRoad==="By Road Liverpool";

function getKPI(flight, tuiStandards, baseKpi) {
  if (flight.airline==="TUI") {
    const s=tuiStandards.find(s=>s.id===flight.tuiStandardId)||tuiStandards[0];
    return {core:s.core, gifts:s.gifts, seal:s.seal};
  }
  const bk=baseKpi||DEFAULT_BASE_KPI;
  return bk[flight.airline]||DEFAULT_BASE_KPI[flight.airline]||DEFAULT_BASE_KPI.easyJet;
}

// ─────────────────────────────────────────────────────────────────────────────
// SAMPLE DATA
// ─────────────────────────────────────────────────────────────────────────────
function generateSampleFlights(dk) {
  const f=[];
  const EZY=[["EZY3495","BER","A319"],["EZY3367","AGP","A320"],["EZY515","IOM","A321"],["EZY3479","KRK","A320"],["EZY2265","RAK","A320"],["EZY2059","ATH","A320"],["EZY1901","GVA","A319"],["EZY4421","JER","A320"],["EZY7731","AMS","A321"],["EZY2803","OSL","A320"],["EZY4102","MAD","A320"],["EZY5530","NCE","A319"],["EZY6614","ALC","A321"],["EZY3381","ZRH","A320"],["EZY8801","MUC","A320"],["EZY2244","CDG","A319"],["EZY9901","PRG","A320"],["EZY1123","TFS","A321"],["EZY4477","PMI","A320"],["EZY6623","DUB","A319"]];
  const FR=[["FR2048","ACE","737"],["FR1503","GDN","737 MAX"],["FR7664","WAW","737"],["FR3344","KSC","737"],["FR4344","TFS","737 MAX"],["FR6558","BCN","737"],["FR6560","NOC","737"],["FR6360","KRK","737 MAX"],["FR613","CRL","737"],["FR3805","FUE","737"],["FR1704","PDV","737 MAX"],["FR767","ORK","737"],["RK8490","LDY","737"],["RK191","BFS","737 MAX"],["FR1175","OPO","737"],["FR6870","CPH","737"],["FR559","DUB","737"],["FR3204","CIA","737 MAX"],["FR38","LIG","737"],["FR3222","CRL","737"]];
  const FR_BYROAD=["None","None","None","By Road Leeds","None","None","By Road Liverpool","None","None","None","None","None","None","None","None","None","By Road Leeds","None","None","None"];
  const TUI=[["TOM2102","FNC","738","738MAX_MH"],["TOM216","BVC","738","738MAX_MH"],["TOM396","SSH","738","738MAX"],["TOM2106","TFS","738","738MAX"],["TOM288","AGA","738","788_LH"],["TOM192","CUN","738","789_LH"],["TOM2146","ACE","738","788_ULH"],["TOM2112","LPA","738","738MAX_LH"],["TOM2132","PUJ","789","789_LH"],["TOM450","HRG","788","788_LH"]];
  EZY.forEach(([num,dest,ac],i)=>f.push({id:uid(),airline:"easyJet",number:num,dest,departure:`${String(Math.floor(i/4)).padStart(2,"0")}:${String((i%4)*15).padStart(2,"0")}`,aircraft:ac,barSetNumber:"",byRoad:"None",tuiStandardId:null,date:dk}));
  FR.forEach(([num,dest,ac],i)=>f.push({id:uid(),airline:"Ryanair",number:num,dest,departure:`${String(Math.floor(i/4)).padStart(2,"0")}:${String((i%4)*15).padStart(2,"0")}`,aircraft:ac,barSetNumber:"",byRoad:FR_BYROAD[i],tuiStandardId:null,date:dk}));
  TUI.forEach(([num,dest,ac,std],i)=>f.push({id:uid(),airline:"TUI",number:num,dest,departure:`${String(6+i).padStart(2,"0")}:00`,aircraft:ac,barSetNumber:"",byRoad:"None",tuiStandardId:std,date:dk}));
  return f;
}

// ─────────────────────────────────────────────────────────────────────────────
// AUTO-ALLOCATE ENGINE
// ─────────────────────────────────────────────────────────────────────────────
function autoAllocate(flights, staff, tuiStandards, baseKpi, contractTypes) {
  const used={};
  const active=staff.filter(s=>!s.restDay);
  active.forEach(s=>{ used[s.id]=0; });
  const CT=contractTypes||DEFAULT_CONTRACT_TYPES;
  const cap=s=>(CT[s.contract||"standard"]||CT["standard"]||{targetMins:450}).targetMins;
  const shiftOrder={early:0,late:1,nights:2};
  const sorted=[...active].sort((a,b)=>(shiftOrder[a.shiftType]??9)-(shiftOrder[b.shiftType]??9));
  const result={};
  flights.forEach(f=>{ result[f.id]={flightId:f.id,corePackerId:null,giftsPackerId:null,sealerId:null}; });
  const byDep=[...flights].sort((a,b)=>toMins(a.departure)-toMins(b.departure));

  // CORE: shift-ordered
  ["early","late","nights"].forEach(sk=>{
    const ss=sorted.filter(s=>s.shiftType===sk);
    AIRLINES.forEach(airline=>{
      byDep.filter(f=>f.airline===airline&&!result[f.id].corePackerId).forEach(f=>{
        const kpi=getKPI(f,tuiStandards,baseKpi);
        const p=[...ss].filter(s=>s.airlines.includes(airline)&&used[s.id]+kpi.core<=cap(s)).sort((a,b)=>used[a.id]-used[b.id])[0];
        if(p){result[f.id].corePackerId=p.id;used[p.id]+=kpi.core;}
      });
    });
  });
  byDep.filter(f=>!result[f.id].corePackerId).forEach(f=>{
    const kpi=getKPI(f,tuiStandards,baseKpi);
    const p=[...sorted].filter(s=>s.airlines.includes(f.airline)&&used[s.id]+kpi.core<=cap(s)).sort((a,b)=>used[a.id]-used[b.id])[0];
    if(p){result[f.id].corePackerId=p.id;used[p.id]+=kpi.core;}
  });

  // SEALING: LBA/LPL deadline first (early/late only), then core packers seal others, then anyone
  const sealFlight=(f,exclude,preferShifts)=>{
    const kpi=getKPI(f,tuiStandards,baseKpi);
    const pool=preferShifts?sorted.filter(s=>preferShifts.includes(s.shiftType)):sorted;
    const s=[...pool].filter(s=>!(exclude||[]).includes(s.id)&&used[s.id]+kpi.seal<=cap(s)).sort((a,b)=>used[a.id]-used[b.id])[0];
    if(s){result[f.id].sealerId=s.id;used[s.id]+=kpi.seal;}
  };
  byDep.filter(f=>isRoadDeadline(f)).forEach(f=>sealFlight(f,[result[f.id].corePackerId].filter(Boolean),["early","late"]));
  ["early","late","nights"].forEach(sk=>{
    sorted.filter(s=>s.shiftType===sk).forEach(pk=>{
      byDep.filter(f=>!result[f.id].sealerId&&result[f.id].corePackerId!==pk.id).forEach(f=>{
        const kpi=getKPI(f,tuiStandards,baseKpi);
        if(used[pk.id]+kpi.seal<=cap(pk)){result[f.id].sealerId=pk.id;used[pk.id]+=kpi.seal;}
      });
    });
  });
  byDep.filter(f=>!result[f.id].sealerId).forEach(f=>sealFlight(f,[result[f.id].corePackerId].filter(Boolean)));

  // GIFTS: one person per airline (placeholder)
  AIRLINES.forEach(airline=>{
    const af=flights.filter(f=>f.airline===airline);
    if(!af.length) return;
    const p=[...sorted].filter(s=>s.airlines.includes(airline)).sort((a,b)=>used[a.id]-used[b.id])[0];
    if(p){af.forEach(f=>{result[f.id].giftsPackerId=p.id;});used[p.id]=Math.min(cap(p),used[p.id]+450);}
  });
  return Object.values(result);
}

// ─────────────────────────────────────────────────────────────────────────────
// PRINT STYLE
// ─────────────────────────────────────────────────────────────────────────────
const PRINT_CSS=`@media print{body *{visibility:hidden!important}.print-zone,.print-zone *{visibility:visible!important}.print-zone{position:fixed!important;top:0;left:0;width:100%;background:#fff!important;z-index:9999}.no-print{display:none!important}@page{margin:6mm;size:A4 landscape}}`;
let _printInjected=false;
const injectPrint=()=>{if(!_printInjected){const s=document.createElement("style");s.innerHTML=PRINT_CSS;document.head.appendChild(s);_printInjected=true;}};

// ─────────────────────────────────────────────────────────────────────────────
// SHARED UI
// ─────────────────────────────────────────────────────────────────────────────
const Inp=({label,...p})=>(
  <div style={{display:"flex",flexDirection:"column",gap:3}}>
    {label&&<label style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,fontWeight:600}}>{label}</label>}
    <input {...p} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:7,color:"#dce8ff",padding:"7px 10px",fontSize:13,outline:"none",width:"100%",boxSizing:"border-box",...(p.style||{})}}/>
  </div>
);
const Sel=({label,children,...p})=>(
  <div style={{display:"flex",flexDirection:"column",gap:3}}>
    {label&&<label style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,fontWeight:600}}>{label}</label>}
    <select {...p} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:7,color:"#dce8ff",padding:"7px 10px",fontSize:13,outline:"none",width:"100%",boxSizing:"border-box",...(p.style||{})}}>{children}</select>
  </div>
);
const Btn=({children,variant="primary",...p})=>{
  const vs={primary:{background:"#3b6cf7",color:"#fff",border:"none"},danger:{background:"#c0392b",color:"#fff",border:"none"},success:{background:"#1e8a4c",color:"#fff",border:"none"},ghost:{background:"transparent",color:"#6b7fa3",border:"1px solid #1e2740"},warn:{background:"#b45309",color:"#fff",border:"none"}};
  return <button {...p} style={{...vs[variant],borderRadius:7,padding:"7px 14px",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",...(p.style||{})}}>{children}</button>;
};
const Card=({children,style={}})=><div style={{background:"#111827",border:"1px solid #1e2740",borderRadius:12,padding:18,...style}}>{children}</div>;
const H3=({children})=><h3 style={{color:"#dce8ff",margin:"0 0 14px",fontSize:15,fontWeight:700}}>{children}</h3>;
const thS={textAlign:"left",padding:"7px 10px",fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,borderBottom:"1px solid #1e2740"};
const tdS={padding:"9px 10px",borderBottom:"1px solid #0d1020",verticalAlign:"middle"};
const AirlineBadge=({airline})=>{ const c=AIRLINE_COLOURS[airline]||{bg:"#333",text:"#fff"}; return <span style={{background:c.bg,color:c.text,padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{airline}</span>; };
const ByRoadBadge=({value,small})=>(!value||value==="None")?null:(<span style={{background:"#f59e0b",color:"#111",fontSize:small?7:9,fontWeight:900,padding:small?"1px 4px":"2px 7px",borderRadius:10,whiteSpace:"nowrap",display:"inline-block"}}>{small?"BY ROAD":value}</span>);
const TuiBadge=({std})=>!std?null:(<span style={{background:std.colour,color:"#fff",fontSize:10,fontWeight:800,padding:"2px 8px",borderRadius:6,whiteSpace:"nowrap"}}>{std.label}</span>);
const ShiftPill=({type})=>{ const st=SHIFT_TYPES[type]; if(!st) return null; return <span style={{background:st.colour+"33",color:st.colour,border:`1px solid ${st.colour}55`,fontSize:9,fontWeight:700,padding:"1px 6px",borderRadius:10,whiteSpace:"nowrap"}}>{st.label}</span>; };

const AirlineTabs=({active,setActive,counts})=>(
  <div style={{display:"flex",gap:0,background:"#0a0e1a",borderRadius:10,overflow:"hidden",border:"1px solid #1e2740",marginBottom:16}}>
    {AIRLINES.map(a=>{const ac=AIRLINE_COLOURS[a];const on=active===a;return(
      <button key={a} onClick={()=>setActive(a)} style={{flex:1,padding:"11px 16px",border:"none",cursor:"pointer",background:on?ac.bg:"transparent",color:on?ac.text:"#6b7fa3",fontWeight:700,fontSize:13,borderRight:"1px solid #1e2740"}}>
        {a} <span style={{fontSize:11,opacity:.8}}>({(counts||{})[a]||0})</span>
      </button>
    );})}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// DAY NAVIGATOR
// ─────────────────────────────────────────────────────────────────────────────
function DayNavigator({currentDate,setCurrentDate}) {
  const [sv,setSv]=useState("");
  const today=new Date();today.setHours(0,0,0,0);
  const isToday=dateKey(currentDate)===dateKey(today);
  const go=e=>{e.preventDefault();const p=new Date(sv);if(!isNaN(p)){p.setHours(0,0,0,0);setCurrentDate(p);setSv("");}};
  return (
    <div style={{background:"#111827",border:"1px solid #1e2740",borderRadius:12,padding:"12px 18px",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
      <Btn variant="ghost" style={{padding:"6px 12px"}} onClick={()=>setCurrentDate(d=>addDays(d,-1))}>← Prev</Btn>
      <div style={{flex:1,textAlign:"center",minWidth:240}}>
        <div style={{fontSize:11,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:1,marginBottom:1}}>Packing Night</div>
        <div style={{fontSize:22,fontWeight:900,color:"#dce8ff"}}>{fmtPackDay(currentDate)}</div>
        <div style={{fontSize:12,color:"#6b7fa3"}}>{fmtPackDate(currentDate)}</div>
        <div style={{fontSize:12,color:"#3b6cf7",marginTop:3}}>✈ Flights depart {fmtDepDay(currentDate)} — {fmtDepShort(currentDate)}</div>
      </div>
      <Btn variant="ghost" style={{padding:"6px 12px"}} onClick={()=>setCurrentDate(d=>addDays(d,1))}>Next →</Btn>
      {!isToday&&<Btn variant="ghost" style={{padding:"5px 10px",fontSize:11}} onClick={()=>{const t=new Date();t.setHours(0,0,0,0);setCurrentDate(t);}}>Today</Btn>}
      <form onSubmit={go} style={{display:"flex",gap:6}}>
        <input type="date" value={sv} onChange={e=>setSv(e.target.value)} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:7,color:"#dce8ff",padding:"6px 10px",fontSize:12,outline:"none"}}/>
        <Btn type="submit" style={{padding:"6px 10px",fontSize:11}}>Go</Btn>
      </form>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STAFF VIEW
// ─────────────────────────────────────────────────────────────────────────────
function StaffView({staff,setStaff,contractTypes}) {
  const [form,setForm]=useState({name:"",airlines:[],shiftType:"early",contract:"standard",restDay:false});
  const [showRest,setShowRest]=useState({early:false,late:false,nights:false});
  const toggleA=a=>setForm(f=>({...f,airlines:f.airlines.includes(a)?f.airlines.filter(x=>x!==a):[...f.airlines,a]}));
  const add=()=>{if(!form.name.trim()||!form.airlines.length) return;setStaff(p=>[...p,{id:uid(),...form}]);setForm(f=>({...f,name:"",restDay:false}));};
  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <Card>
        <H3>Add Staff Member</H3>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr auto",gap:10,marginBottom:12,alignItems:"end"}}>
          <Inp label="Full Name" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. John Smith"/>
          <Sel label="Shift" value={form.shiftType} onChange={e=>setForm(f=>({...f,shiftType:e.target.value}))}>
            <option value="early">Early (06:00–13:30)</option>
            <option value="late">Late (13:30–22:00)</option>
            <option value="nights">Nights (21:00–06:30)</option>
          </Sel>
          <Sel label="Contract" value={form.contract} onChange={e=>setForm(f=>({...f,contract:e.target.value}))}>
            {Object.entries(contractTypes||DEFAULT_CONTRACT_TYPES).map(([k,ct])=>(
              <option key={k} value={k}>{ct.label}</option>
            ))}
          </Sel>
          <div>
            <label style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:3}}>Rest Day?</label>
            <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",padding:"8px 0",fontSize:13,color:"#dce8ff"}}>
              <input type="checkbox" checked={form.restDay} onChange={e=>setForm(f=>({...f,restDay:e.target.checked}))}/>
              Rest Day
            </label>
          </div>
        </div>
        <div style={{marginBottom:12}}>
          <label style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:6}}>Airlines (Packing)</label>
          <div style={{display:"flex",gap:8}}>
            {AIRLINES.map(a=>(
              <button key={a} onClick={()=>toggleA(a)} style={{padding:"6px 14px",borderRadius:20,fontSize:12,fontWeight:700,cursor:"pointer",border:"2px solid",background:form.airlines.includes(a)?AIRLINE_COLOURS[a].bg:"transparent",color:form.airlines.includes(a)?AIRLINE_COLOURS[a].text:"#6b7fa3",borderColor:form.airlines.includes(a)?AIRLINE_COLOURS[a].bg:"#1e2740"}}>{a}</button>
            ))}
          </div>
        </div>
        <Btn onClick={add}>+ Add Staff Member</Btn>
      </Card>

      {["early","late","nights"].map(sk=>{
        const st=SHIFT_TYPES[sk];
        const working=staff.filter(s=>s.shiftType===sk&&!s.restDay);
        const resting=staff.filter(s=>s.shiftType===sk&&s.restDay);
        if(!working.length&&!resting.length) return null;
        return (
          <Card key={sk}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <ShiftPill type={sk}/>
                <span style={{color:"#dce8ff",fontWeight:700,fontSize:14}}>{st.label} Shift</span>
                <span style={{color:"#4a5a7a",fontSize:12}}>{st.start}–{st.end}</span>
                <span style={{color:"#4ade80",fontSize:12,fontWeight:600}}>{working.length} working</span>
                {resting.length>0&&<span style={{color:"#6b7fa3",fontSize:12}}>{resting.length} rest day{resting.length>1?"s":""}</span>}
              </div>
              {resting.length>0&&(
                <button onClick={()=>setShowRest(p=>({...p,[sk]:!p[sk]}))} style={{background:"none",border:"1px solid #1e2740",borderRadius:6,color:"#6b7fa3",cursor:"pointer",padding:"4px 12px",fontSize:11}}>
                  {showRest[sk]?"▲ Hide":"▼ Show"} rest days
                </button>
              )}
            </div>
            <table style={{width:"100%",borderCollapse:"collapse"}}>
              <thead><tr>{["Name","Airlines (Pack)","Contract","Can Seal",""].map(h=><th key={h} style={thS}>{h}</th>)}</tr></thead>
              <tbody>
                {working.map(s=>(
                  <tr key={s.id}>
                    <td style={{...tdS,color:"#dce8ff",fontWeight:700}}>{s.name}</td>
                    <td style={tdS}><div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{s.airlines.map(a=><AirlineBadge key={a} airline={a}/>)}</div></td>
                    <td style={{...tdS,fontSize:12,color:"#8a9bc4"}}>{((contractTypes||DEFAULT_CONTRACT_TYPES)[s.contract||"standard"]||(contractTypes||DEFAULT_CONTRACT_TYPES)["standard"]||{label:s.contract||"standard"}).label}</td>
                    <td style={{...tdS,fontSize:12,color:"#4ade80"}}>All airlines ✓</td>
                    <td style={{...tdS,textAlign:"right",display:"flex",gap:6,justifyContent:"flex-end"}}>
                      <Btn variant="warn" style={{padding:"3px 9px",fontSize:11}} onClick={()=>setStaff(p=>p.map(x=>x.id===s.id?{...x,restDay:true}:x))}>Rest Day</Btn>
                      <Btn variant="danger" style={{padding:"3px 9px",fontSize:11}} onClick={()=>setStaff(p=>p.filter(x=>x.id!==s.id))}>Remove</Btn>
                    </td>
                  </tr>
                ))}
                {showRest[sk]&&resting.length>0&&resting.map(s=>(
                  <tr key={s.id} style={{background:"#0a0e1a",opacity:.5}}>
                    <td style={{...tdS,color:"#4a5a7a",fontStyle:"italic",textDecoration:"line-through"}}>{s.name}</td>
                    <td style={tdS}><div style={{display:"flex",gap:5,flexWrap:"wrap"}}>{s.airlines.map(a=><AirlineBadge key={a} airline={a}/>)}</div></td>
                    <td style={{...tdS,fontSize:12,color:"#3a4a6b"}}>{((contractTypes||DEFAULT_CONTRACT_TYPES)[s.contract||"standard"]||(contractTypes||DEFAULT_CONTRACT_TYPES)["standard"]||{label:s.contract||"standard"}).label}</td>
                    <td style={{...tdS,fontSize:11,color:"#3a4a6b",fontStyle:"italic"}}>REST DAY</td>
                    <td style={{...tdS,textAlign:"right",display:"flex",gap:6,justifyContent:"flex-end"}}>
                      <Btn variant="ghost" style={{padding:"3px 9px",fontSize:11}} onClick={()=>setStaff(p=>p.map(x=>x.id===s.id?{...x,restDay:false}:x))}>Restore</Btn>
                      <Btn variant="danger" style={{padding:"3px 9px",fontSize:11}} onClick={()=>setStaff(p=>p.filter(x=>x.id!==s.id))}>Remove</Btn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FLIGHTS VIEW  — 3 airline tabs
// ─────────────────────────────────────────────────────────────────────────────
function FlightsView({flights,setFlights,tuiStandards,currentDate,baseKpi}) {
  const dk=dateKey(currentDate);
  const [tab,setTab]=useState("easyJet");
  const [form,setForm]=useState({number:"",dest:"",departure:"",aircraft:"A320",barSetNumber:"",byRoad:"None",tuiStandardId:DEFAULT_TUI_STANDARDS[0].id});
  const dayFlights=flights.filter(f=>f.date===dk);
  const counts=Object.fromEntries(AIRLINES.map(a=>[a,dayFlights.filter(f=>f.airline===a).length]));
  const acTypes={easyJet:["A319","A320","A321"],Ryanair:["737","737 MAX"],TUI:["738","788","789"]};
  const isTUI=tab==="TUI";
  const kpiPrev=isTUI?(tuiStandards.find(s=>s.id===form.tuiStandardId)||tuiStandards[0]):(baseKpi[tab]||DEFAULT_BASE_KPI[tab]);
  const tabFlights=dayFlights.filter(f=>f.airline===tab).sort((a,b)=>toMins(a.departure)-toMins(b.departure));
  const add=()=>{
    if(!form.number.trim()||!form.departure||!form.dest.trim()) return;
    setFlights(p=>[...p,{id:uid(),...form,airline:tab,date:dk}]);
    setForm(f=>({...f,number:"",dest:"",departure:"",barSetNumber:""}));
  };
  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{background:"#111827",border:"1px solid #1e2740",borderRadius:10,padding:"10px 16px"}}>
        <div style={{fontSize:11,color:"#6b7fa3",letterSpacing:1,textTransform:"uppercase"}}>Packing night</div>
        <div style={{fontSize:16,fontWeight:900,color:"#dce8ff"}}>{fmtPackDay(currentDate)} · {fmtPackDate(currentDate)}</div>
        <div style={{fontSize:12,color:"#3b6cf7"}}>✈ Departing {fmtDepDay(currentDate)}, {fmtDepShort(currentDate)}</div>
      </div>
      <AirlineTabs active={tab} setActive={a=>{setTab(a);setForm(f=>({...f,aircraft:acTypes[a][0]}));}} counts={counts}/>
      <Card>
        <H3>Add {tab} Flight</H3>
        <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:10}}>
          <Inp label="Flight No." value={form.number} onChange={e=>setForm(f=>({...f,number:e.target.value.toUpperCase()}))} placeholder={tab==="easyJet"?"EZY2012":tab==="Ryanair"?"FR3344":"TOM2102"}/>
          <Inp label="Destination" value={form.dest} onChange={e=>setForm(f=>({...f,dest:e.target.value.toUpperCase()}))} placeholder="BER"/>
          <Inp label="Departure" type="time" value={form.departure} onChange={e=>setForm(f=>({...f,departure:e.target.value}))}/>
          <Sel label="Aircraft" value={form.aircraft} onChange={e=>setForm(f=>({...f,aircraft:e.target.value}))}>
            {acTypes[tab].map(a=><option key={a}>{a}</option>)}
          </Sel>
          <Inp label="Bar Set No." value={form.barSetNumber} onChange={e=>setForm(f=>({...f,barSetNumber:e.target.value}))} placeholder="e.g. 1113"/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:isTUI?"1fr 1fr 1fr":"1fr 1fr",gap:10,marginBottom:12}}>
          <Sel label="By Road" value={form.byRoad} onChange={e=>setForm(f=>({...f,byRoad:e.target.value}))}>
            {BY_ROAD_OPTIONS.map(o=><option key={o}>{o}</option>)}
          </Sel>
          {isTUI&&<Sel label="Bar Standard" value={form.tuiStandardId} onChange={e=>setForm(f=>({...f,tuiStandardId:e.target.value}))}>
            {tuiStandards.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
          </Sel>}
          <div>
            <label style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:3}}>KPI Preview</label>
            <div style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:7,padding:"7px 10px",fontSize:12,color:"#8a9bc4"}}>
              Core {fmt(kpiPrev.core)} · Gifts {fmt(kpiPrev.gifts)} · Seal {fmt(kpiPrev.seal)}
            </div>
          </div>
        </div>
        <Btn onClick={add}>+ Add {tab} Flight</Btn>
      </Card>
      <Card>
        <H3>{tab} Flights ({tabFlights.length})</H3>
        {tabFlights.length===0
          ?<p style={{color:"#3a4a6b",textAlign:"center",padding:"20px 0"}}>No {tab} flights added yet.</p>
          :<table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>{["Dep","Flight","Dest","A/C","Bar Set",isTUI?"Standard":"By Road",""].map(h=><th key={h} style={thS}>{h}</th>)}</tr></thead>
            <tbody>{tabFlights.map(f=>{
              const std=isTUI?tuiStandards.find(s=>s.id===f.tuiStandardId):null;
              return (
                <tr key={f.id}>
                  <td style={{...tdS,color:"#3b6cf7",fontFamily:"monospace",fontWeight:700}}>{f.departure}</td>
                  <td style={{...tdS,color:"#dce8ff",fontWeight:700}}>{f.number}</td>
                  <td style={{...tdS,color:"#dce8ff"}}>{f.dest}</td>
                  <td style={{...tdS,color:"#8a9bc4"}}>{f.aircraft}</td>
                  <td style={{...tdS,color:"#f59e0b",fontFamily:"monospace",fontWeight:700}}>{f.barSetNumber||<span style={{color:"#2a3a5a"}}>TBC</span>}</td>
                  <td style={tdS}>{std?<TuiBadge std={std}/>:<><ByRoadBadge value={f.byRoad}/>{isRoadDeadline(f)&&<div style={{fontSize:8,color:"#c0392b",marginTop:1}}>⏰ Seal by 21:00</div>}</>}</td>
                  <td style={{...tdS,textAlign:"right"}}><Btn variant="danger" style={{padding:"3px 9px",fontSize:11}} onClick={()=>setFlights(p=>p.filter(x=>x.id!==f.id))}>✕</Btn></td>
                </tr>
              );
            })}</tbody>
          </table>
        }
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PRINTABLE SCHEDULE — matches real dnata Bar Packing Schedule sheet exactly
// ─────────────────────────────────────────────────────────────────────────────
function PrintSchedule({airline,flights,staff,allocations,tuiStandards,baseKpi,packingDate,contractTypes}) {
  const staffById=Object.fromEntries(staff.map(s=>[s.id,s]));
  const allocMap=Object.fromEntries((allocations||[]).map(a=>[a.flightId,a]));
  const aFlights=[...flights].filter(f=>f.airline===airline).sort((a,b)=>toMins(a.departure)-toMins(b.departure));
  const ac=AIRLINE_COLOURS[airline];
  const depDay=fmtDepDay(packingDate).toUpperCase();
  const depDate=fmtDepShort(packingDate).replace(/ /g,"-");

  // Staff hours summary for TUI header
  const PST=contractTypes||DEFAULT_CONTRACT_TYPES;
  const staffHours=["early","late","nights"].map(sk=>{
    const ss=staff.filter(s=>s.shiftType===sk&&!s.restDay&&s.airlines.includes(airline));
    const hrs=ss.reduce((sum,s)=>sum+(PST[s.contract||"standard"]?.shiftMins||510)/60,0);
    return {label:SHIFT_TYPES[sk].label,hrs:hrs.toFixed(2),count:ss.length};
  });
  const totalHrs=staffHours.reduce((s,x)=>s+parseFloat(x.hrs),0);

  // Summary lines at bottom
  const summaryLines=staff.filter(s=>!s.restDay&&s.airlines.includes(airline)).map(s=>{
    const cF=allocations.filter(a=>a.corePackerId===s.id&&flights.find(f=>f.id===a.flightId&&f.airline===airline)).length;
    const gF=allocations.filter(a=>a.giftsPackerId===s.id&&flights.find(f=>f.id===a.flightId&&f.airline===airline)).length;
    const sF=allocations.filter(a=>a.sealerId===s.id&&flights.find(f=>f.id===a.flightId)).length;
    const parts=[];
    if(cF) parts.push(`${cF} ${airline==="Ryanair"?"FR":airline==="easyJet"?"EK":"TOM"} Core Bar${cF>1?"s":""}`);
    if(gF) parts.push(`Gifts`);
    if(sF) parts.push(`${sF} Seal${sF>1?"s":""}`);
    if(!parts.length) return null;
    return `${s.name} on ${SHIFT_TYPES[s.shiftType]?.label||""}, ${parts.join(" + ")}`;
  }).filter(Boolean);

  const b="1px solid #999";
  const bH={background:"#d8d8d8",fontWeight:700,fontSize:8,textAlign:"center",border:b,padding:"2px 3px",verticalAlign:"middle"};
  const bC={border:b,padding:"2px 4px",fontSize:8,verticalAlign:"middle"};

  return (
    <div style={{background:"#fff",color:"#000",fontFamily:"Arial,Helvetica,sans-serif",fontSize:8,padding:"6px 8px",width:"100%"}}>
      {/* TOP HEADER */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",borderBottom:"2px solid #000",paddingBottom:4,marginBottom:5}}>
        <div>
          <div style={{fontSize:13,fontWeight:900,letterSpacing:1}}>dnata</div>
          {airline==="TUI"
            ?<><div style={{fontSize:9,fontWeight:700,textTransform:"uppercase"}}>SCHEDULED</div><div style={{fontSize:9,fontWeight:700,textTransform:"uppercase"}}>BAR PACKING SCHEDULE</div></>
            :<div style={{fontSize:9,fontWeight:700,textTransform:"uppercase"}}>{airline.toUpperCase()} BAR PACKING SCHEDULE</div>
          }
        </div>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:11,fontWeight:900,color:ac.bg}}>{airline==="easyJet"?"EasyJet":airline}</div>
          <div style={{fontSize:9,color:"#555"}}>Flights Departing</div>
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{fontSize:11,fontWeight:800}}>{depDay}</div>
          <div style={{fontSize:9}}>{depDate}</div>
        </div>
        {/* TUI staffing hours box */}
        {airline==="TUI"&&(
          <div style={{border:"1px solid #999",padding:"2px 6px",fontSize:7,minWidth:160}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:2,textAlign:"center",fontWeight:700,borderBottom:"1px solid #999",paddingBottom:1,marginBottom:1}}>
              <span>Earlies</span><span>Lates</span><span>Nights</span><span>Total</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr",gap:2,textAlign:"center"}}>
              {staffHours.map(x=><span key={x.label}>{x.hrs}</span>)}
              <span style={{fontWeight:700}}>{totalHrs.toFixed(2)}</span>
            </div>
            <div style={{fontSize:6,color:"#888",marginTop:2,textAlign:"center"}}>Screening Labour Required / Sealing Labour Required</div>
          </div>
        )}
      </div>

      {/* COLUMN HEADERS — exactly as per real sheet */}
      <table style={{width:"100%",borderCollapse:"collapse",tableLayout:"fixed"}}>
        <colgroup>
          <col style={{width:28}}/><col style={{width:42}}/><col style={{width:24}}/><col style={{width:32}}/>
          {airline==="TUI"&&<col style={{width:36}}/>}
          <col style={{width:4}}/>{/* By Road flag col */}
          <col style={{width:75}}/><col style={{width:75}}/>
          <col style={{width:44}}/><col style={{width:14}}/><col style={{width:14}}/><col style={{width:14}}/><col style={{width:68}}/><col style={{width:20}}/>
        </colgroup>
        <thead>
          <tr>
            <th style={bH}>Departure Time</th>
            <th style={bH}>Flight Number</th>
            <th style={bH}>Dest</th>
            <th style={bH}>Aircraft Type</th>
            {airline==="TUI"&&<th style={bH}>Bar Std</th>}
            <th style={bH}/>
            <th style={bH}>Packer 1 / Day</th>
            <th style={bH}>Packer 2 / Day</th>
            <th style={bH}>Bar Number</th>
            <th style={bH}>Bar Packed</th>
            <th style={bH}>Gifts</th>
            <th style={bH}>Holding Area</th>
            <th style={bH}>Sealer</th>
            <th style={bH}>Sealed Yes/No</th>
          </tr>
        </thead>
        <tbody>
          {aFlights.length===0&&<tr><td colSpan={airline==="TUI"?14:13} style={{...bC,textAlign:"center",padding:10,color:"#888"}}>No flights scheduled.</td></tr>}
          {aFlights.map(f=>{
            const al=allocMap[f.id]||{};
            const kpi=getKPI(f,tuiStandards,baseKpi);
            const std=airline==="TUI"?tuiStandards.find(s=>s.id===f.tuiStandardId):null;
            const coreName=staffById[al.corePackerId]?.name||"";
            const coreShift=staffById[al.corePackerId]?SHIFT_TYPES[staffById[al.corePackerId].shiftType]?.label:"";
            const giftsName=staffById[al.giftsPackerId]?.name||"";
            const giftsShift=staffById[al.giftsPackerId]?SHIFT_TYPES[staffById[al.giftsPackerId].shiftType]?.label:"";
            const sealName=staffById[al.sealerId]?.name||"";
            const sealShift=staffById[al.sealerId]?SHIFT_TYPES[staffById[al.sealerId].shiftType]?.label:"";
            const deadline=isRoadDeadline(f);
            const byRoadBg=f.byRoad&&f.byRoad!=="None"?"#ff9800":"transparent";
            // Each flight = 2 rows: CORE BAR row + GIFTS row
            return [
              <tr key={f.id+"a"} style={{background:deadline?"#fffbe6":"#fff"}}>
                <td style={bC} rowSpan={2}><strong>{f.departure}</strong></td>
                <td style={bC} rowSpan={2}>
                  <div style={{fontWeight:700}}>{f.number}</div>
                  {f.byRoad&&f.byRoad!=="None"&&(
                    <div style={{background:"#ff9800",color:"#fff",fontSize:6,fontWeight:900,padding:"0 3px",borderRadius:2,display:"inline-block",marginTop:1}}>
                      By Road {f.byRoad.replace("By Road ","")}
                    </div>
                  )}
                  {deadline&&<div style={{fontSize:6,color:"#c0392b",fontWeight:700}}>⏰ SEAL BY 21:00</div>}
                </td>
                <td style={bC} rowSpan={2}>{f.dest}</td>
                <td style={bC} rowSpan={2}>
                  <div>{f.aircraft}</div>
                  {std&&<div style={{background:std.colour,color:"#fff",fontSize:5,fontWeight:900,padding:"0 2px",borderRadius:2,marginTop:1}}>{std.label}</div>}
                </td>
                {airline==="TUI"&&<td style={bC} rowSpan={2}>{std&&<span style={{background:std.colour,color:"#fff",fontSize:6,padding:"0 3px",borderRadius:2,fontWeight:700}}>{std.label}</span>}</td>}
                {/* By Road flag */}
                <td style={{...bC,background:byRoadBg,writingMode:"vertical-rl",textOrientation:"mixed",fontSize:5,color:"#fff",fontWeight:700,padding:0,textAlign:"center"}} rowSpan={2}>
                  {f.byRoad&&f.byRoad!=="None"?f.byRoad.replace("By Road ",""):""}
                </td>
                {/* CORE BAR row */}
                <td style={{...bC,background:"#f0f4ff"}}>
                  <div style={{fontSize:6,color:"#888",fontWeight:700,letterSpacing:.5}}>CORE BAR</div>
                  <div style={{fontWeight:700,fontSize:8}}>{coreName}</div>
                  <div style={{fontSize:6,color:"#888"}}>{coreShift}</div>
                </td>
                <td style={{...bC,background:"#f0f4ff"}} rowSpan={2}>
                  <div style={{fontSize:6,color:"#888",fontWeight:700,letterSpacing:.5}}>GIFTS</div>
                  <div style={{fontWeight:700,fontSize:8}}>{giftsName}</div>
                  <div style={{fontSize:6,color:"#888"}}>{giftsShift}</div>
                </td>
                <td style={{...bC,fontFamily:"monospace",fontWeight:700,fontSize:10,textAlign:"center"}} rowSpan={2}>{f.barSetNumber||""}</td>
                <td style={{...bC,textAlign:"center"}} rowSpan={2}>{coreName?"✓":""}</td>
                <td style={{...bC,textAlign:"center"}} rowSpan={2}>{giftsName?"✓":""}</td>
                <td style={{...bC,textAlign:"center"}} rowSpan={2}></td>
                <td style={{...bC,background:"#f4f0ff"}} rowSpan={2}>
                  <div style={{fontWeight:700,fontSize:8}}>{sealName}</div>
                  <div style={{fontSize:6,color:"#888"}}>{sealShift}</div>
                </td>
                <td style={{...bC,textAlign:"center",fontSize:7}} rowSpan={2}>Yes / No</td>
              </tr>,
              <tr key={f.id+"b"} style={{background:deadline?"#fffbe6":"#fff"}}>
                <td style={{...bC,background:"#fff8f0"}}>
                  <div style={{fontSize:6,color:"#888",fontWeight:700,letterSpacing:.5}}>GIFTS</div>
                </td>
              </tr>
            ];
          })}
        </tbody>
      </table>

      {/* STAFF SUMMARY */}
      {summaryLines.length>0&&(
        <div style={{marginTop:6,borderTop:"2px solid #555",paddingTop:4}}>
          {summaryLines.map((l,i)=><div key={i} style={{fontSize:8,marginBottom:1}}>{l}</div>)}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PRINTABLE WORKSHEET — matches real dnata Bar Packers Work Schedule exactly
// ─────────────────────────────────────────────────────────────────────────────
function PrintWorksheet({staffMember,rows,tuiStandards,baseKpi,staffById,packingDate}) {
  const b="1px solid #bbb";
  const c={border:b,padding:"2px 4px",fontSize:8,verticalAlign:"top"};
  const lbl={fontSize:7,color:"#555",textTransform:"uppercase",fontWeight:700,letterSpacing:.3};
  const val={borderBottom:"1px solid #bbb",minHeight:12,fontSize:9,fontWeight:600,paddingBottom:1};

  return (
    <div style={{background:"#fff",color:"#000",fontFamily:"Arial,Helvetica,sans-serif",padding:"6px 10px",fontSize:8}}>
      {/* HEADER */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",borderBottom:"2px solid #000",paddingBottom:4,marginBottom:6}}>
        <div style={{fontSize:12,fontWeight:900,letterSpacing:1}}>dnata</div>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:11,fontWeight:900}}>
            {rows[0]?.flight?.airline==="easyJet"?"EasyJet":rows[0]?.flight?.airline||""}
          </div>
          <div style={{fontSize:9,fontWeight:700,textTransform:"uppercase"}}>BAR PACKERS WORK SCHEDULE</div>
        </div>
        <div style={{textAlign:"right",fontSize:9}}>
          <div style={{fontWeight:700}}>{fmtPackDay(packingDate)}</div>
        </div>
      </div>

      {/* PACKER NAME BOX */}
      <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:8}}>
        <div style={{border:"2px solid #000",padding:"3px 12px",minWidth:220}}>
          <div style={{fontSize:7,color:"#555",textTransform:"uppercase",marginBottom:1}}>Packer(s)</div>
          <div style={{fontSize:16,fontWeight:900}}>{staffMember.name}</div>
        </div>
        <div style={{display:"flex",gap:8}}>
          {["Core Packer","Gifts Packer","Sealer"].map(role=>{
            const n=rows.filter(r=>r.role===role).length;
            if(!n) return null;
            const rc={"Core Packer":"#FF8C00","Gifts Packer":"#6B46C1","Sealer":"#1565C0"}[role];
            return (
              <div key={role} style={{border:`2px solid ${rc}`,borderRadius:4,padding:"2px 8px",textAlign:"center"}}>
                <div style={{fontSize:6,color:rc,fontWeight:700,textTransform:"uppercase"}}>{role}</div>
                <div style={{fontSize:13,fontWeight:900}}>{n}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FLIGHT BLOCKS — 2 per row like real sheet */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
        {rows.map(({flight:f,role,alloc:a})=>{
          const kpi=getKPI(f,tuiStandards,baseKpi);
          const myKpi=role==="Core Packer"?kpi.core:role==="Gifts Packer"?kpi.gifts:kpi.seal;
          const std=f.airline==="TUI"?tuiStandards.find(s=>s.id===f.tuiStandardId):null;
          const rc={"Core Packer":"#FF8C00","Gifts Packer":"#6B46C1","Sealer":"#1565C0"}[role]||"#333";
          const coreName=staffById[a.corePackerId]?.name||"";
          const giftsName=staffById[a.giftsPackerId]?.name||"";
          const sealName=staffById[a.sealerId]?.name||"";
          return (
            <div key={f.id+role} style={{border:"1px solid #999",borderRadius:2,overflow:"hidden"}}>
              {/* Flight header */}
              <div style={{background:"#e8e8e8",borderBottom:"1px solid #999",padding:"2px 6px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <span style={{fontWeight:900,fontSize:10}}>{f.number}</span>
                  <span style={{fontSize:7}}>{f.airline} · {f.dest}</span>
                  {std&&<span style={{background:std.colour,color:"#fff",fontSize:6,fontWeight:700,padding:"0 4px",borderRadius:2}}>{std.label}</span>}
                  {f.byRoad&&f.byRoad!=="None"&&<span style={{background:"#ff9800",color:"#fff",fontSize:6,fontWeight:900,padding:"0 4px",borderRadius:2}}>{f.byRoad.replace("By Road ","BR ")}</span>}
                </div>
                <span style={{background:rc,color:"#fff",padding:"1px 6px",borderRadius:8,fontSize:7,fontWeight:900}}>{role.toUpperCase()}</span>
              </div>

              <div style={{display:"flex"}}>
                {/* LEFT: flight details */}
                <div style={{flex:"0 0 110px",padding:"3px 5px",borderRight:"1px solid #ccc",fontSize:7}}>
                  {[["Packer",staffMember.name],["Packing Day",fmtPackDay(packingDate)],["Pack",role.replace(" Packer","").replace("r","r")],["FLT No.",f.number],["DEST",f.dest],["A/C TYPE",f.aircraft],["BAR TYPE",std?.label||"NEU"],["PICK UP",""],["DEPT DATE",fmtDepShort(packingDate)],["DEPT DAY",fmtDepDay(packingDate)]].map(([l,v])=>(
                    <div key={l} style={{display:"flex",gap:3,marginBottom:1}}>
                      <span style={{color:"#888",minWidth:42,flexShrink:0,fontWeight:600,fontSize:6}}>{l}</span>
                      <span style={{borderBottom:"1px solid #ddd",flex:1,fontWeight:v?700:400,fontSize:7}}>{v||"\u00a0"}</span>
                    </div>
                  ))}
                  {/* Team */}
                  <div style={{borderTop:"1px solid #ddd",marginTop:2,paddingTop:2}}>
                    {[["Packer",coreName,a.corePackerId===staffMember.id],["Gifts",giftsName,a.giftsPackerId===staffMember.id],["Sealer",sealName,a.sealerId===staffMember.id]].map(([l,n,me])=>(
                      <div key={l} style={{display:"flex",justifyContent:"space-between",fontSize:6,marginBottom:1}}>
                        <span style={{color:"#888",fontWeight:700}}>{l}:</span>
                        <span style={{fontWeight:me?900:400}}>{n}{me?" ★":""}</span>
                      </div>
                    ))}
                    <div style={{fontSize:6,background:"#f5f5f5",border:"1px solid #ddd",padding:"0 3px",marginTop:1}}>
                      KPI: <strong>{fmt(myKpi)}</strong>
                    </div>
                  </div>
                </div>

                {/* CENTRE: bar table + uplifts */}
                <div style={{flex:1,padding:"3px 5px",borderRight:"1px solid #ccc"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",marginBottom:4}}>
                    <thead>
                      <tr>{["Bar Number","Total Pieces","C208 Number","Bar Start Time"].map(h=><th key={h} style={{border:"1px solid #bbb",background:"#eee",padding:"1px 3px",fontSize:6,fontWeight:700,textAlign:"center"}}>{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {[f.barSetNumber,"",""].map((v,i)=>(
                        <tr key={i}><td style={{border:"1px solid #bbb",padding:"1px 3px",fontSize:8,fontWeight:v?700:400,fontFamily:v?"monospace":"inherit",minHeight:12}}>{v||"\u00a0"}</td>{[1,2,3].map(x=><td key={x} style={{border:"1px solid #bbb",padding:"2px 3px",minHeight:12}}/>)}</tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{fontSize:6,fontWeight:700,color:"#555",marginBottom:2}}>Special Uplifts</div>
                  <table style={{width:"100%",borderCollapse:"collapse",marginBottom:3}}>
                    <thead><tr>{["Champagne","","Soft Toys","Bar Finish Time"].map((h,i)=><th key={i} style={{border:"1px solid #bbb",background:"#eee",padding:"1px 3px",fontSize:6,fontWeight:700,textAlign:"center"}}>{h}</th>)}</tr></thead>
                    <tbody><tr>
                      <td style={{border:"1px solid #bbb",padding:"1px 3px",fontSize:7,textAlign:"center"}}>Full / Half</td>
                      <td style={{border:"1px solid #bbb",padding:"1px 3px"}}></td>
                      <td style={{border:"1px solid #bbb",padding:"1px 3px"}}></td>
                      <td style={{border:"1px solid #bbb",padding:"1px 3px"}}></td>
                    </tr></tbody>
                  </table>
                </div>

                {/* RIGHT: compliance */}
                <div style={{flex:"0 0 105px",padding:"3px 5px",background:"#fafafa",fontSize:7}}>
                  <div style={{fontWeight:700,fontSize:6,color:"#555",textTransform:"uppercase",marginBottom:2}}>Other Information</div>
                  <div style={{marginBottom:3}}>
                    <div style={{fontWeight:700,marginBottom:1}}>BY ROAD BHX</div>
                    <div style={{borderBottom:"1px solid #bbb",height:10}}/>
                  </div>
                  <div style={{marginBottom:3}}>
                    <div style={{fontWeight:700,marginBottom:1}}>HAS A RANDOM DATE CHECK BEEN COMPLETED?</div>
                    <div style={{display:"flex",gap:8}}>
                      <label style={{display:"flex",alignItems:"center",gap:2,fontSize:7}}><input type="radio" name={`rdc-${f.id}-${staffMember.id}`} style={{width:8,height:8}}/>YES</label>
                      <label style={{display:"flex",alignItems:"center",gap:2,fontSize:7}}><input type="radio" name={`rdc-${f.id}-${staffMember.id}`} style={{width:8,height:8}}/>NO</label>
                    </div>
                  </div>
                  <div style={{marginBottom:3}}>
                    <div style={{fontWeight:700,marginBottom:1}}>HAVE ALL ACTIVE RED ALERTS BEEN ACTIONED?</div>
                    <div style={{display:"flex",gap:6}}>
                      {["YES","NO","N/A"].map(o=><label key={o} style={{display:"flex",alignItems:"center",gap:2,fontSize:7}}><input type="radio" name={`ra-${f.id}-${staffMember.id}`} style={{width:8,height:8}}/>{o}</label>)}
                    </div>
                  </div>
                  <div>
                    <div style={{fontWeight:700,marginBottom:1}}>Bar Converted FROM / TO<br/>Please State</div>
                    <div style={{borderBottom:"1px solid #bbb",height:10,marginBottom:2}}/>
                    <div style={{borderBottom:"1px solid #bbb",height:10}}/>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {/* Pad to even number for grid */}
        {rows.length%2===1&&<div/>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCHEDULE VIEW
// ─────────────────────────────────────────────────────────────────────────────
function ScheduleView({flights,staff,allocations,setAllocations,tuiStandards,baseKpi,currentDate,hourlyRate,contractTypes}) {
  const [tab,setTab]=useState("easyJet");
  const [printZone,setPrintZone]=useState(null);
  injectPrint();

  const runAlloc=()=>setAllocations(autoAllocate(flights,staff,tuiStandards,baseKpi,contractTypes));
  const unalloc=flights.filter(f=>!(allocations||[]).find(a=>a.flightId===f.id&&a.corePackerId)).length;
  const staffById=Object.fromEntries(staff.map(s=>[s.id,s]));
  const allocMap=Object.fromEntries((allocations||[]).map(a=>[a.flightId,a]));
  const activeStaff=staff.filter(s=>!s.restDay);
  const RATE=hourlyRate||13.50;
  const CT=contractTypes||DEFAULT_CONTRACT_TYPES;

  const handlePrint=zone=>{setPrintZone(zone);setTimeout(()=>{window.print();setTimeout(()=>setPrintZone(null),600);},120);};

  const setRole=(fid,role,sid)=>{
    setAllocations(prev=>{
      const ex=prev.find(a=>a.flightId===fid);
      if(ex) return prev.map(a=>a.flightId===fid?{...a,[role]:sid||null}:a);
      return [...prev,{flightId:fid,corePackerId:null,giftsPackerId:null,sealerId:null,[role]:sid||null}];
    });
  };

  const labourMetrics=useMemo(()=>AIRLINES.map(airline=>{
    const af=flights.filter(f=>f.airline===airline); if(!af.length) return null;
    const as=activeStaff.filter(s=>s.airlines.includes(airline));
    const tShift=as.reduce((s,m)=>s+CT[m.contract||"standard"]?.shiftMins||510,0);
    const tCap=as.reduce((s,m)=>s+CT[m.contract||"standard"]?.targetMins||450,0);
    const dem=af.reduce((s,f)=>{const k=getKPI(f,tuiStandards,baseKpi);return s+k.core+k.seal;},0)+450;
    const used={};as.forEach(s=>{used[s.id]=0;});
    allocations.forEach(a=>{
      const f=flights.find(x=>x.id===a.flightId&&x.airline===airline);if(!f) return;
      const k=getKPI(f,tuiStandards,baseKpi);
      if(a.corePackerId&&used[a.corePackerId]!==undefined) used[a.corePackerId]+=k.core;
      if(a.sealerId&&used[a.sealerId]!==undefined) used[a.sealerId]+=k.seal;
    });
    const tUsed=Object.values(used).reduce((a,b)=>a+b,0);
    const idle=Math.max(0,tShift-tUsed);const sh=Math.max(0,dem-tCap);
    return {airline,f:af.length,s:as.length,tShift,tCap,dem,tUsed,idle,sh,
      paid:(tShift/60)*RATE,idleCost:(idle/60)*RATE,shCost:(sh/60)*RATE,
      util:tCap>0?Math.round((tUsed/tCap)*100):0};
  }).filter(Boolean),[flights,activeStaff,allocations,tuiStandards,baseKpi,RATE]);

  // Per-airline workload
  const tabStaff=activeStaff.filter(s=>s.airlines.includes(tab));
  const allUsed={};activeStaff.forEach(s=>{allUsed[s.id]=0;});
  allocations.forEach(a=>{
    const f=flights.find(x=>x.id===a.flightId);if(!f) return;
    const k=getKPI(f,tuiStandards,baseKpi);
    if(a.corePackerId&&allUsed[a.corePackerId]!==undefined) allUsed[a.corePackerId]+=k.core;
    if(a.giftsPackerId&&allUsed[a.giftsPackerId]!==undefined) allUsed[a.giftsPackerId]+=k.gifts;
    if(a.sealerId&&allUsed[a.sealerId]!==undefined) allUsed[a.sealerId]+=k.seal;
  });

  const tabFlights=[...flights].filter(f=>f.airline===tab).sort((a,b)=>toMins(a.departure)-toMins(b.departure));
  const counts=Object.fromEntries(AIRLINES.map(a=>[a,flights.filter(f=>f.airline===a).length]));
  const schTh={padding:"5px 7px",fontSize:9,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.7,borderBottom:"2px solid #1e2740",background:"#0d1020",fontWeight:700,textAlign:"left",whiteSpace:"nowrap"};
  const schTd={padding:"5px 7px",fontSize:11,color:"#dce8ff",verticalAlign:"middle",borderBottom:"1px solid #0d1020"};

  const StaffSel=({fid,role,value,pool})=>(
    <select value={value||""} onChange={e=>setRole(fid,role,e.target.value)} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:5,color:value?"#dce8ff":"#4a5a7a",padding:"3px 5px",fontSize:10,outline:"none",width:"100%"}}>
      <option value="">— unassigned —</option>
      {(pool||tabStaff).map(s=>(
        <option key={s.id} value={s.id}>{s.name} ({SHIFT_TYPES[s.shiftType]?.label})</option>
      ))}
    </select>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {printZone?.startsWith("sch-")&&(
        <div className="print-zone">
          <PrintSchedule airline={printZone.replace("sch-","")} flights={flights} staff={staff} allocations={allocations} tuiStandards={tuiStandards} baseKpi={baseKpi} packingDate={currentDate} contractTypes={CT}/>
        </div>
      )}

      {/* Header */}
      <div style={{background:"#111827",border:"1px solid #1e2740",borderRadius:12,padding:"12px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
        <div>
          <div style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:1}}>dnata · Bar Packing Schedule · Manchester</div>
          <div style={{fontSize:18,fontWeight:900,color:"#dce8ff",marginTop:2}}>Packing — {fmtPackDay(currentDate)}</div>
          <div style={{fontSize:12,color:"#3b6cf7"}}>✈ Flights depart {fmtDepDay(currentDate)}, {fmtDepShort(currentDate)}</div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          {unalloc>0&&allocations.length>0&&<div style={{fontSize:12,color:"#ff8585",background:"#2a1010",border:"1px solid #c0392b",borderRadius:8,padding:"4px 12px"}}>⚠ {unalloc} unallocated</div>}
          <Btn onClick={runAlloc} variant="success">⚡ Auto-Allocate All</Btn>
          <Btn onClick={()=>handlePrint(`sch-${tab}`)} variant="ghost" style={{fontSize:11}} className="no-print">🖨 Print {tab} Schedule</Btn>
        </div>
      </div>

      {/* Labour metrics */}
      {allocations.length>0&&labourMetrics.length>0&&(
        <div style={{background:"#0d1020",border:"1px solid #1e2740",borderRadius:12,padding:"14px 18px"}}>
          <div style={{fontSize:11,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:1,fontWeight:700,marginBottom:12}}>💷 Labour Cost Summary</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:12}}>
            {labourMetrics.map(m=>{
              const ac=AIRLINE_COLOURS[m.airline];
              const uc=m.util>95?"#c0392b":m.util>75?"#1e8a4c":"#d4820a";
              return (
                <div key={m.airline} style={{background:"#111827",border:`2px solid ${ac.bg}44`,borderRadius:10,overflow:"hidden"}}>
                  <div style={{background:ac.bg,padding:"6px 12px",display:"flex",justifyContent:"space-between"}}>
                    <span style={{color:ac.text,fontWeight:900}}>{m.airline}</span>
                    <span style={{color:ac.text,fontSize:11,opacity:.85}}>{m.f} flights · {m.s} staff</span>
                  </div>
                  <div style={{padding:"10px 12px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                      <span style={{fontSize:10,color:"#6b7fa3"}}>Utilisation</span>
                      <span style={{fontSize:12,fontWeight:700,color:uc}}>{m.util}%</span>
                    </div>
                    <div style={{background:"#1e2740",borderRadius:4,height:6,overflow:"hidden",marginBottom:8}}>
                      <div style={{width:`${Math.min(100,m.util)}%`,background:uc,height:"100%",borderRadius:4}}/>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:"3px 8px",fontSize:11,marginBottom:8}}>
                      <span style={{color:"#6b7fa3"}}>Paid shift time</span><span style={{color:"#dce8ff",fontWeight:600,textAlign:"right"}}>{(m.tShift/60).toFixed(1)}h</span>
                      <span style={{color:"#6b7fa3"}}>Work demand</span><span style={{color:m.sh>0?"#ff8585":"#4ade80",fontWeight:700,textAlign:"right"}}>{(m.dem/60).toFixed(1)}h</span>
                      {m.idle>0&&<><span style={{color:"#d4820a"}}>Idle time</span><span style={{color:"#d4820a",fontWeight:700,textAlign:"right"}}>{(m.idle/60).toFixed(1)}h</span></>}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:4,borderTop:"1px solid #1e2740",paddingTop:8}}>
                      {[["Paid","#dce8ff",`£${m.paid.toFixed(0)}`],["Idle","#d4820a",`£${m.idleCost.toFixed(0)}`],[m.sh>0?"Short":"Good",m.sh>0?"#ff8585":"#4ade80",m.sh>0?`-£${m.shCost.toFixed(0)}`:"✓"]].map(([l,col,v])=>(
                        <div key={l} style={{textAlign:"center"}}><div style={{fontSize:8,color:"#6b7fa3"}}>{l.toUpperCase()}</div><div style={{fontSize:13,fontWeight:900,color:col}}>{v}</div></div>
                      ))}
                    </div>
                    {m.sh>0&&<div style={{marginTop:6,background:"#2a1010",border:"1px solid #c0392b",borderRadius:5,padding:"4px 8px",fontSize:10,color:"#ff8585"}}>⚠ {(m.sh/60).toFixed(1)}h shortfall · ~{Math.ceil(m.sh/450)} more staff needed</div>}
                    {m.idle>60&&m.sh===0&&<div style={{marginTop:6,background:"#1a1200",border:"1px solid #d4820a",borderRadius:5,padding:"4px 8px",fontSize:10,color:"#d4820a"}}>⚠ {(m.idle/60).toFixed(1)}h idle — consider reducing staffing</div>}
                  </div>
                </div>
              );
            })}
          </div>
          {labourMetrics.length>1&&(()=>{
            const tp=labourMetrics.reduce((a,m)=>a+m.paid,0);const ti=labourMetrics.reduce((a,m)=>a+m.idleCost,0);
            return <div style={{marginTop:10,borderTop:"1px solid #1e2740",paddingTop:10,display:"flex",gap:20,justifyContent:"flex-end",fontSize:12}}>
              <span style={{color:"#8a9bc4"}}>Total paid: <strong style={{color:"#dce8ff"}}>£{tp.toFixed(0)}</strong></span>
              <span style={{color:"#8a9bc4"}}>Total idle: <strong style={{color:"#d4820a"}}>£{ti.toFixed(0)}</strong></span>
            </div>;
          })()}
        </div>
      )}

      {/* Airline tabs */}
      <AirlineTabs active={tab} setActive={setTab} counts={counts}/>

      {/* Workload by shift */}
      <Card style={{padding:"12px 16px"}}>
        {["early","late","nights"].map(sk=>{
          const ss=tabStaff.filter(s=>s.shiftType===sk);if(!ss.length) return null;
          const st=SHIFT_TYPES[sk];
          return (
            <div key={sk} style={{marginBottom:8}}>
              <div style={{fontSize:9,color:st.colour,textTransform:"uppercase",letterSpacing:.8,fontWeight:700,marginBottom:5}}>{st.label} ({st.start}–{st.end})</div>
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                {ss.map(s=>{
                  const tgt=CT[s.contract||"standard"]?.targetMins||450;
                  const m=allUsed[s.id]||0;const pct=Math.min(100,(m/tgt)*100);
                  const col=pct>100?"#c0392b":pct>90?"#d4820a":"#1e8a4c";
                  return (
                    <div key={s.id} style={{textAlign:"center",minWidth:70}}>
                      <div style={{fontSize:9,color:"#6b7fa3",marginBottom:2,whiteSpace:"nowrap",overflow:"hidden",maxWidth:70,textOverflow:"ellipsis"}} title={s.name}>{s.name.split(" ")[0]}</div>
                      <div style={{background:"#1e2740",borderRadius:3,height:5,width:70}}><div style={{width:`${pct}%`,background:col,height:"100%",borderRadius:3}}/></div>
                      <div style={{fontSize:9,color:col,marginTop:1}}>{fmt(m)}<span style={{color:"#3a4a6b"}}>/{fmt(tgt)}</span></div>
                      {s.contract==="legacy"&&<div style={{fontSize:7,color:"#f59e0b"}}>legacy</div>}
                      {s.contract==="extended"&&<div style={{fontSize:7,color:"#60a5fa"}}>10h</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </Card>

      {/* Schedule table */}
      <Card style={{padding:0,overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:900}}>
          <thead>
            <tr>{["Dep","Flight","Dest","A/C",tab==="TUI"?"Standard":"Flags","Bar Set","Core Packer","Gifts Packer","Sealer","Packed ✓","Gifts ✓","Holding ✓","Sealed"].map(h=>(
              <th key={h} style={schTh}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {tabFlights.length===0
              ?<tr><td colSpan={13} style={{...schTd,textAlign:"center",padding:24,color:"#3a4a6b"}}>No {tab} flights for this packing night.</td></tr>
              :tabFlights.map(f=>{
                const a=allocMap[f.id]||{};
                const kpi=getKPI(f,tuiStandards,baseKpi);
                const std=f.airline==="TUI"?tuiStandards.find(s=>s.id===f.tuiStandardId):null;
                const lb={borderLeft:`3px solid ${AIRLINE_COLOURS[f.airline].bg}`};
                const miss=allocations.length>0&&(!a.corePackerId||!a.sealerId);
                return (
                  <tr key={f.id} style={{background:miss?"#150a0a":"transparent"}}>
                    <td style={{...schTd,...lb,fontFamily:"monospace",fontWeight:700,color:"#3b6cf7"}}>{f.departure}</td>
                    <td style={schTd}>
                      <div style={{fontWeight:700}}>{f.number}</div>
                      {f.byRoad&&f.byRoad!=="None"&&<ByRoadBadge value={f.byRoad} small/>}
                      {isRoadDeadline(f)&&<div style={{fontSize:7,color:"#c0392b",marginTop:1}}>⏰ 21:00</div>}
                    </td>
                    <td style={schTd}>{f.dest}</td>
                    <td style={{...schTd,color:"#8a9bc4"}}>{f.aircraft}</td>
                    <td style={schTd}>{std?<TuiBadge std={std}/>:null}</td>
                    <td style={schTd}>
                      <input defaultValue={f.barSetNumber} placeholder="TBC"
                        style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:5,color:"#f59e0b",padding:"3px 6px",fontSize:11,width:65,outline:"none",fontFamily:"monospace",fontWeight:700}}/>
                    </td>
                    <td style={{...schTd,minWidth:130}}>
                      <StaffSel fid={f.id} role="corePackerId" value={a.corePackerId} pool={tabStaff}/>
                      <div style={{fontSize:8,color:"#4a5a7a",marginTop:1}}>KPI {fmt(kpi.core)}</div>
                    </td>
                    <td style={{...schTd,minWidth:130}}>
                      <StaffSel fid={f.id} role="giftsPackerId" value={a.giftsPackerId} pool={tabStaff}/>
                      <div style={{fontSize:8,color:"#4a5a7a",marginTop:1}}>KPI {fmt(kpi.gifts)}</div>
                    </td>
                    <td style={{...schTd,minWidth:140}}>
                      <StaffSel fid={f.id} role="sealerId" value={a.sealerId} pool={activeStaff}/>
                      <div style={{fontSize:8,color:"#4a5a7a",marginTop:1}}>KPI {fmt(kpi.seal)}</div>
                    </td>
                    {[0,1,2].map(i=><td key={i} style={{...schTd,textAlign:"center"}}><div style={{width:14,height:14,border:"1px solid #2a3a5a",borderRadius:3,margin:"auto"}}/></td>)}
                    <td style={schTd}>
                      <div style={{display:"flex",gap:4,justifyContent:"center"}}>
                        {["Y","N"].map(v=><label key={v} style={{fontSize:10,display:"flex",gap:2,alignItems:"center",cursor:"pointer"}}><input type="radio" name={`sealed-${f.id}`}/>{v}</label>)}
                      </div>
                    </td>
                  </tr>
                );
              })
            }
          </tbody>
        </table>
      </Card>

      {/* Staff summary */}
      {allocations.length>0&&(
        <Card style={{padding:"12px 16px"}}>
          <div style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,marginBottom:8}}>Staff Summary — {tab}</div>
          {tabStaff.map(s=>{
            const cF=allocations.filter(a=>a.corePackerId===s.id&&flights.find(f=>f.id===a.flightId&&f.airline===tab)).length;
            const gF=allocations.filter(a=>a.giftsPackerId===s.id&&flights.find(f=>f.id===a.flightId&&f.airline===tab)).length;
            const sF=allocations.filter(a=>a.sealerId===s.id&&flights.find(f=>f.id===a.flightId)).length;
            if(!cF&&!gF&&!sF) return null;
            return (
              <div key={s.id} style={{fontSize:12,marginBottom:3,display:"flex",gap:6,alignItems:"center"}}>
                <ShiftPill type={s.shiftType}/>
                <span style={{color:"#dce8ff",fontWeight:700}}>{s.name}:</span>
                {cF>0&&<span style={{color:"#f59e0b"}}>{cF} Core</span>}
                {gF>0&&<span style={{color:"#a78bfa"}}>{gF} Gifts</span>}
                {sF>0&&<span style={{color:"#60a5fa"}}>{sF} Seal{sF>1?"s":""}</span>}
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WORKSHEETS VIEW
// ─────────────────────────────────────────────────────────────────────────────
function WorksheetsView({flights,staff,allocations,tuiStandards,baseKpi,currentDate,contractTypes}) {
  const [printId,setPrintId]=useState(null);
  injectPrint();
  const staffById=Object.fromEntries(staff.map(s=>[s.id,s]));
  const allocMap=Object.fromEntries((allocations||[]).map(a=>[a.flightId,a]));
  const getRows=sid=>{
    const rows=[];
    flights.forEach(f=>{
      const a=allocMap[f.id];if(!a) return;
      if(a.corePackerId===sid)  rows.push({flight:f,role:"Core Packer", alloc:a});
      if(a.giftsPackerId===sid) rows.push({flight:f,role:"Gifts Packer",alloc:a});
      if(a.sealerId===sid)      rows.push({flight:f,role:"Sealer",       alloc:a});
    });
    return rows.sort((a,b)=>toMins(a.flight.departure)-toMins(b.flight.departure));
  };
  const hp=sid=>{setPrintId(sid);setTimeout(()=>{window.print();setTimeout(()=>setPrintId(null),600);},120);};
  const active=staff.filter(s=>!s.restDay);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <p style={{color:"#6b7fa3",margin:0,fontSize:13}}>Individual worksheets per packer. Click Print to print a single sheet.</p>
      {printId&&(()=>{const s=active.find(x=>x.id===printId);const rows=getRows(printId);return(
        <div className="print-zone"><PrintWorksheet staffMember={s} rows={rows} tuiStandards={tuiStandards} baseKpi={baseKpi} staffById={staffById} packingDate={currentDate}/></div>
      );})()}
      {allocations.length===0&&<p style={{color:"#3a4a6b",textAlign:"center",padding:40}}>No allocations yet — go to Schedule and press Auto-Allocate.</p>}
      {["early","late","nights"].map(sk=>{
        const ss=active.filter(s=>s.shiftType===sk);
        const withWork=ss.filter(s=>getRows(s.id).length>0);
        if(!withWork.length) return null;
        const st=SHIFT_TYPES[sk];
        return (
          <div key={sk}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10,padding:"6px 0",borderBottom:"1px solid #1e2740"}}>
              <ShiftPill type={sk}/>
              <span style={{color:"#dce8ff",fontWeight:700,fontSize:14}}>{st.label} Shift — {st.start}–{st.end}</span>
            </div>
            {withWork.map(s=>{
              const rows=getRows(s.id);
              return (
                <div key={s.id} style={{border:"1px solid #1e2740",borderRadius:12,overflow:"hidden",marginBottom:12}}>
                  <div style={{background:"#0d1020",padding:"10px 18px",display:"flex",justifyContent:"space-between",alignItems:"center"}} className="no-print">
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <ShiftPill type={s.shiftType}/>
                      <span style={{fontSize:15,fontWeight:900,color:"#dce8ff"}}>{s.name}</span>
                      <span style={{fontSize:12,color:"#4a5a7a"}}>{rows.length} flight{rows.length>1?"s":""} assigned</span>
                    </div>
                    <Btn onClick={()=>hp(s.id)} variant="ghost" style={{padding:"4px 10px",fontSize:11}}>🖨 Print Worksheet</Btn>
                  </div>
                  <div style={{padding:10,background:"#fff"}}>
                    <PrintWorksheet staffMember={s} rows={rows} tuiStandards={tuiStandards} baseKpi={baseKpi} staffById={staffById} packingDate={currentDate}/>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SETTINGS VIEW
// ─────────────────────────────────────────────────────────────────────────────
function SettingsView({tuiStandards,setTuiStandards,baseKpi,setBaseKpi,hourlyRate,setHourlyRate,contractTypes,setContractTypes}) {
  const [eid,setEid]=useState(null);
  const [ef,setEf]=useState({});
  const [kpiEdit,setKpiEdit]=useState(null);
  const startEdit=std=>{setEid(std.id);setEf({...std});};
  const save=()=>{setTuiStandards(p=>p.map(s=>s.id===eid?{...ef,core:Number(ef.core),gifts:Number(ef.gifts),seal:Number(ef.seal)}:s));setEid(null);};
  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      {/* easyJet + Ryanair KPI */}
      <Card>
        <H3>easyJet & Ryanair KPI Times</H3>
        <p style={{color:"#6b7fa3",fontSize:13,margin:"0 0 14px"}}>Adjust core pack, gifts and seal KPI minutes for easyJet and Ryanair.</p>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>{["Airline","Core Pack (min)","Gifts (min)","Seal (min)",""].map(h=><th key={h} style={thS}>{h}</th>)}</tr></thead>
          <tbody>{["easyJet","Ryanair"].map(airline=>{
            const kpi=baseKpi[airline]||DEFAULT_BASE_KPI[airline];
            const ed=kpiEdit===airline;
            return (
              <tr key={airline}>
                <td style={tdS}><AirlineBadge airline={airline}/></td>
                {ed?["core","gifts","seal"].map(fld=>(
                  <td key={fld} style={tdS}><div style={{display:"flex",alignItems:"center",gap:4}}>
                    <input type="number" value={kpi[fld]} onChange={e=>setBaseKpi(p=>({...p,[airline]:{...p[airline],[fld]:Number(e.target.value)}}))}
                      style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:6,color:"#dce8ff",padding:"4px 8px",fontSize:12,outline:"none",width:64}}/>
                    <span style={{color:"#4a5a7a",fontSize:11}}>min</span>
                  </div></td>
                )):[
                  <td key="c" style={{...tdS,color:"#f59e0b",fontWeight:700}}>{fmt(kpi.core)}</td>,
                  <td key="g" style={{...tdS,color:"#a78bfa",fontWeight:700}}>{fmt(kpi.gifts)}</td>,
                  <td key="s" style={{...tdS,color:"#60a5fa",fontWeight:700}}>{fmt(kpi.seal)}</td>,
                ]}
                <td style={tdS}>{ed?<Btn onClick={()=>setKpiEdit(null)} variant="success" style={{padding:"3px 10px",fontSize:11}}>Done</Btn>:<Btn onClick={()=>setKpiEdit(airline)} variant="ghost" style={{padding:"3px 10px",fontSize:11}}>Edit</Btn>}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </Card>

      {/* TUI standards */}
      <Card>
        <H3>TUI Bar Standards — KPI Times</H3>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr>{["Standard","Core Pack","Gifts","Seal",""].map(h=><th key={h} style={thS}>{h}</th>)}</tr></thead>
          <tbody>{tuiStandards.map(std=>(
            <tr key={std.id}>
              {eid===std.id?(
                <>
                  <td style={tdS}><div style={{display:"flex",gap:8,alignItems:"center"}}>
                    <input type="color" value={ef.colour} onChange={e=>setEf(f=>({...f,colour:e.target.value}))} style={{width:28,height:28,border:"none",borderRadius:4,cursor:"pointer"}}/>
                    <input value={ef.label} onChange={e=>setEf(f=>({...f,label:e.target.value}))} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:6,color:"#dce8ff",padding:"4px 8px",fontSize:12,outline:"none",width:130}}/>
                  </div></td>
                  {["core","gifts","seal"].map(fld=>(
                    <td key={fld} style={tdS}><div style={{display:"flex",alignItems:"center",gap:4}}>
                      <input type="number" value={ef[fld]} onChange={e=>setEf(f=>({...f,[fld]:e.target.value}))} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:6,color:"#dce8ff",padding:"4px 8px",fontSize:12,outline:"none",width:60}}/>
                      <span style={{color:"#4a5a7a",fontSize:11}}>min</span>
                    </div></td>
                  ))}
                  <td style={tdS}><div style={{display:"flex",gap:6}}><Btn onClick={save} variant="success" style={{padding:"3px 10px",fontSize:11}}>Save</Btn><Btn onClick={()=>setEid(null)} variant="ghost" style={{padding:"3px 10px",fontSize:11}}>Cancel</Btn></div></td>
                </>
              ):(
                <>
                  <td style={tdS}><TuiBadge std={std}/></td>
                  <td style={{...tdS,color:"#f59e0b",fontWeight:700}}>{fmt(std.core)}</td>
                  <td style={{...tdS,color:"#a78bfa",fontWeight:700}}>{fmt(std.gifts)}</td>
                  <td style={{...tdS,color:"#60a5fa",fontWeight:700}}>{fmt(std.seal)}</td>
                  <td style={tdS}><Btn onClick={()=>startEdit(std)} variant="ghost" style={{padding:"3px 10px",fontSize:11}}>Edit</Btn></td>
                </>
              )}
            </tr>
          ))}</tbody>
        </table>
      </Card>

      {/* Labour rate */}
      <Card>
        <H3>Labour Cost Settings</H3>
        <div style={{display:"flex",alignItems:"center",gap:10,maxWidth:280,marginBottom:8}}>
          <span style={{fontSize:14,color:"#dce8ff",fontWeight:700}}>£</span>
          <input type="number" step="0.01" min="0" value={hourlyRate} onChange={e=>setHourlyRate(parseFloat(e.target.value)||0)}
            style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:7,color:"#dce8ff",padding:"8px 12px",fontSize:15,outline:"none",width:90,fontWeight:700}}/>
          <span style={{fontSize:12,color:"#6b7fa3"}}>per hour</span>
        </div>
        <div style={{fontSize:11,color:"#4a5a7a"}}>
          8h = £{(hourlyRate*8).toFixed(2)} · 8.5h = £{(hourlyRate*8.5).toFixed(2)} · 10h = £{(hourlyRate*10).toFixed(2)} per person per shift
        </div>
      </Card>

      {/* Contract Types — editable, add new */}
      <Card>
        <H3>Contract Types</H3>
        <p style={{color:"#6b7fa3",fontSize:13,margin:"0 0 14px"}}>
          Edit shift length and KPI target for each contract. Add new contract types as needed.
          <br/><span style={{color:"#f59e0b",fontSize:11}}>⚠ KPI target = productive work time. Staff cannot be allocated beyond this limit.</span>
        </p>
        <table style={{width:"100%",borderCollapse:"collapse",marginBottom:16}}>
          <thead>
            <tr>{["Key","Label","Shift Length","KPI Target (productive)","Cost/shift",""].map(h=><th key={h} style={thS}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {Object.entries(contractTypes).map(([key,ct])=>{
              const isBuiltIn=["standard","legacy","extended"].includes(key);
              const [editing,setEditing]=useState(false);
              const [draft,setDraft]=useState({...ct});
              const save=()=>{
                setContractTypes(p=>({...p,[key]:{...draft,shiftMins:Number(draft.shiftMins),targetMins:Number(draft.targetMins)}}));
                setEditing(false);
              };
              return (
                <tr key={key}>
                  <td style={{...tdS,fontFamily:"monospace",color:"#3b6cf7",fontWeight:700,fontSize:11}}>{key}</td>
                  {editing?(
                    <>
                      <td style={tdS}><input value={draft.label} onChange={e=>setDraft(d=>({...d,label:e.target.value}))} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:6,color:"#dce8ff",padding:"4px 8px",fontSize:12,outline:"none",width:160}}/></td>
                      <td style={tdS}><div style={{display:"flex",alignItems:"center",gap:4}}>
                        <input type="number" value={draft.shiftMins} onChange={e=>setDraft(d=>({...d,shiftMins:e.target.value}))} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:6,color:"#dce8ff",padding:"4px 8px",fontSize:12,outline:"none",width:64}}/>
                        <span style={{color:"#4a5a7a",fontSize:11}}>min ({(draft.shiftMins/60).toFixed(1)}h)</span>
                      </div></td>
                      <td style={tdS}><div style={{display:"flex",alignItems:"center",gap:4}}>
                        <input type="number" value={draft.targetMins} onChange={e=>setDraft(d=>({...d,targetMins:e.target.value}))} style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:6,color:"#f59e0b",padding:"4px 8px",fontSize:12,outline:"none",width:64}}/>
                        <span style={{color:"#4a5a7a",fontSize:11}}>min ({(draft.targetMins/60).toFixed(1)}h)</span>
                      </div></td>
                      <td style={{...tdS,color:"#4ade80"}}>£{((draft.shiftMins/60)*hourlyRate).toFixed(2)}</td>
                      <td style={{...tdS}}><div style={{display:"flex",gap:6}}>
                        <Btn onClick={save} variant="success" style={{padding:"3px 10px",fontSize:11}}>Save</Btn>
                        <Btn onClick={()=>setEditing(false)} variant="ghost" style={{padding:"3px 10px",fontSize:11}}>Cancel</Btn>
                      </div></td>
                    </>
                  ):(
                    <>
                      <td style={{...tdS,color:"#dce8ff",fontWeight:600}}>{ct.label}</td>
                      <td style={{...tdS,color:"#8a9bc4"}}>{ct.shiftMins} min ({(ct.shiftMins/60).toFixed(1)}h)</td>
                      <td style={{...tdS,color:"#f59e0b",fontWeight:600}}>{ct.targetMins} min ({(ct.targetMins/60).toFixed(1)}h)</td>
                      <td style={{...tdS,color:"#4ade80",fontWeight:600}}>£{((ct.shiftMins/60)*hourlyRate).toFixed(2)}</td>
                      <td style={tdS}><div style={{display:"flex",gap:6}}>
                        <Btn onClick={()=>{setDraft({...ct});setEditing(true);}} variant="ghost" style={{padding:"3px 10px",fontSize:11}}>Edit</Btn>
                        {!isBuiltIn&&<Btn onClick={()=>setContractTypes(p=>{const n={...p};delete n[key];return n;})} variant="danger" style={{padding:"3px 10px",fontSize:11}}>Remove</Btn>}
                      </div></td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Add new contract type */}
        {(()=>{
          const [nf,setNf]=useState({key:"",label:"",shiftMins:510,targetMins:450});
          const addNew=()=>{
            if(!nf.key.trim()||!nf.label.trim()) return;
            const k=nf.key.toLowerCase().replace(/\s+/g,"-");
            if(contractTypes[k]) return;
            setContractTypes(p=>({...p,[k]:{label:nf.label,shiftMins:Number(nf.shiftMins),targetMins:Number(nf.targetMins)}}));
            setNf({key:"",label:"",shiftMins:510,targetMins:450});
          };
          return (
            <div style={{borderTop:"1px solid #1e2740",paddingTop:14}}>
              <div style={{fontSize:11,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,marginBottom:8}}>Add New Contract Type</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr auto",gap:10,alignItems:"end"}}>
                <Inp label="Key (unique ID)" value={nf.key} onChange={e=>setNf(f=>({...f,key:e.target.value.toLowerCase().replace(/\s/g,"-")}))} placeholder="e.g. temp"/>
                <Inp label="Label" value={nf.label} onChange={e=>setNf(f=>({...f,label:e.target.value}))} placeholder="e.g. Temporary (9h)"/>
                <div>
                  <label style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:3}}>Shift Length (min)</label>
                  <input type="number" value={nf.shiftMins} onChange={e=>setNf(f=>({...f,shiftMins:e.target.value}))}
                    style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:7,color:"#dce8ff",padding:"7px 10px",fontSize:13,outline:"none",width:"100%",boxSizing:"border-box"}}/>
                </div>
                <div>
                  <label style={{fontSize:10,color:"#6b7fa3",textTransform:"uppercase",letterSpacing:.8,fontWeight:600,display:"block",marginBottom:3}}>KPI Target (min)</label>
                  <input type="number" value={nf.targetMins} onChange={e=>setNf(f=>({...f,targetMins:e.target.value}))}
                    style={{background:"#0a0e1a",border:"1px solid #1e2740",borderRadius:7,color:"#f59e0b",padding:"7px 10px",fontSize:13,outline:"none",width:"100%",boxSizing:"border-box"}}/>
                </div>
                <Btn onClick={addNew} variant="success" style={{whiteSpace:"nowrap"}}>+ Add</Btn>
              </div>
              <div style={{marginTop:6,fontSize:11,color:"#3a4a6b"}}>
                Preview: {(nf.shiftMins/60).toFixed(1)}h shift · {(nf.targetMins/60).toFixed(1)}h KPI target · £{((nf.shiftMins/60)*hourlyRate).toFixed(2)}/shift
              </div>
            </div>
          );
        })()}
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [mainTab,setMainTab]=useState("schedule");
  const [tuiStandards,setTuiStandards]=useState(DEFAULT_TUI_STANDARDS);
  const [baseKpi,setBaseKpi]=useState({...DEFAULT_BASE_KPI});
  const [hourlyRate,setHourlyRate]=useState(13.50);
  const [contractTypes,setContractTypes]=useState({...DEFAULT_CONTRACT_TYPES});
  const [currentDate,setCurrentDate]=useState(()=>{const d=new Date();d.setHours(0,0,0,0);return d;});
  const dk=dateKey(currentDate);
  const todayKey=dateKey(new Date());
  const [allFlights,setAllFlights]=useState(()=>generateSampleFlights(todayKey));
  const [allAllocations,setAllAllocations]=useState([]);

  const [staff,setStaff]=useState([
    // EARLY 06:00–13:30
    {id:"s1", name:"John Kean",         airlines:["easyJet","Ryanair"],       shiftType:"early",  contract:"standard", restDay:false},
    {id:"s2", name:"Jenny Jones",       airlines:["easyJet","Ryanair"],       shiftType:"early",  contract:"standard", restDay:false},
    {id:"s3", name:"Mark Woolley",      airlines:["easyJet","Ryanair","TUI"], shiftType:"early",  contract:"legacy",   restDay:false},
    {id:"s4", name:"Azhar Mohammed",    airlines:["Ryanair","TUI"],           shiftType:"early",  contract:"standard", restDay:false},
    {id:"s5", name:"Shahid Amin",       airlines:["TUI"],                     shiftType:"early",  contract:"standard", restDay:false},
    {id:"s6", name:"Bozena Sambroska",  airlines:["TUI"],                     shiftType:"early",  contract:"standard", restDay:false},
    {id:"s7", name:"David Sullivan",    airlines:["TUI","Ryanair"],           shiftType:"early",  contract:"standard", restDay:false},
    // Early rest days
    {id:"s21",name:"Priya Sharma",      airlines:["easyJet","Ryanair"],       shiftType:"early",  contract:"standard", restDay:true},
    {id:"s22",name:"Liam O'Brien",      airlines:["easyJet"],                 shiftType:"early",  contract:"legacy",   restDay:true},
    {id:"s23",name:"Nina Kowalski",     airlines:["Ryanair","TUI"],           shiftType:"early",  contract:"standard", restDay:true},
    // LATE 13:30–22:00
    {id:"s8", name:"Dave Ibbo",         airlines:["easyJet","Ryanair","TUI"], shiftType:"late",   contract:"standard", restDay:false},
    {id:"s9", name:"Denny Punnose",     airlines:["easyJet","Ryanair"],       shiftType:"late",   contract:"standard", restDay:false},
    {id:"s10",name:"Chris Gordon",      airlines:["TUI","Ryanair"],           shiftType:"late",   contract:"standard", restDay:false},
    {id:"s11",name:"Boubacar Bah",      airlines:["TUI","Ryanair"],           shiftType:"late",   contract:"standard", restDay:false},
    {id:"s12",name:"Adewale A",         airlines:["easyJet","Ryanair"],       shiftType:"late",   contract:"legacy",   restDay:false},
    {id:"s13",name:"Jean Bourcray",     airlines:["easyJet","Ryanair"],       shiftType:"late",   contract:"standard", restDay:false},
    {id:"s14",name:"Bernie Hudson",     airlines:["TUI"],                     shiftType:"late",   contract:"extended", restDay:false},
    // Late rest days
    {id:"s24",name:"Omar Farouq",       airlines:["easyJet","Ryanair","TUI"], shiftType:"late",   contract:"standard", restDay:true},
    {id:"s25",name:"Cecilia Mwangi",    airlines:["TUI"],                     shiftType:"late",   contract:"extended", restDay:true},
    {id:"s26",name:"Tariq Hassan",      airlines:["Ryanair"],                 shiftType:"late",   contract:"standard", restDay:true},
    // NIGHTS 21:00–06:30
    {id:"s15",name:"Muhammad Slam",     airlines:["easyJet","Ryanair"],       shiftType:"nights", contract:"standard", restDay:false},
    {id:"s16",name:"Siu Lun Cheung",    airlines:["easyJet"],                 shiftType:"nights", contract:"standard", restDay:false},
    {id:"s17",name:"Conner T",          airlines:["easyJet","Ryanair"],       shiftType:"nights", contract:"standard", restDay:false},
    {id:"s18",name:"Yu Kai Chin",       airlines:["Ryanair"],                 shiftType:"nights", contract:"standard", restDay:false},
    {id:"s19",name:"Dennis Sebastian",  airlines:["Ryanair"],                 shiftType:"nights", contract:"legacy",   restDay:false},
    {id:"s20",name:"Ajn Das",           airlines:["TUI"],                     shiftType:"nights", contract:"standard", restDay:false},
    // Nights rest days
    {id:"s27",name:"Fatima Al-Rashid",  airlines:["easyJet","TUI"],           shiftType:"nights", contract:"standard", restDay:true},
    {id:"s28",name:"Leon Baptiste",     airlines:["Ryanair"],                 shiftType:"nights", contract:"legacy",   restDay:true},
    {id:"s29",name:"Mei-Ling Chan",     airlines:["easyJet","Ryanair"],       shiftType:"nights", contract:"standard", restDay:true},
  ]);

  const dayFlights=useMemo(()=>allFlights.filter(f=>f.date===dk),[allFlights,dk]);
  const dayAllocs=useMemo(()=>allAllocations.filter(a=>dayFlights.find(f=>f.id===a.flightId)),[allAllocations,dayFlights]);
  const setDayFlights=u=>setAllFlights(p=>{const o=p.filter(f=>f.date!==dk);const c=p.filter(f=>f.date===dk);return [...o,...(typeof u==="function"?u(c):u)];});
  const setDayAllocs=u=>setAllAllocations(p=>{const ids=new Set(allFlights.filter(f=>f.date===dk).map(f=>f.id));const o=p.filter(a=>!ids.has(a.flightId));const c=p.filter(a=>ids.has(a.flightId));return [...o,...(typeof u==="function"?u(c):u)];});

  const tabs=[{id:"staff",label:"👤 Staff"},{id:"flights",label:"✈️ Flights"},{id:"schedule",label:"📋 Schedule"},{id:"worksheets",label:"📄 Worksheets"},{id:"settings",label:"⚙️ Settings"}];
  const workingCount=staff.filter(s=>!s.restDay).length;
  const restCount=staff.filter(s=>s.restDay).length;

  return (
    <div style={{minHeight:"100vh",background:"#080d1a",fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif",color:"#dce8ff"}}>
      {/* Top bar */}
      <div style={{background:"#0d1020",borderBottom:"1px solid #1e2740",padding:"10px 24px",display:"flex",alignItems:"center",gap:14,flexWrap:"wrap"}}>
        <div>
          <div style={{fontSize:18,fontWeight:900}}><span style={{color:"#3b6cf7"}}>dnata</span> · CateringScheduler</div>
          <div style={{fontSize:9,color:"#3b6cf7",letterSpacing:2,textTransform:"uppercase"}}>Airline Bar Operations · Manchester</div>
        </div>
        <div style={{marginLeft:"auto",display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
          {AIRLINES.map(a=>(
            <div key={a} style={{display:"flex",alignItems:"center",gap:4}}>
              <AirlineBadge airline={a}/>
              <span style={{fontSize:11,color:"#4a5a7a"}}>{dayFlights.filter(f=>f.airline===a).length}</span>
            </div>
          ))}
          <div style={{width:1,height:20,background:"#1e2740"}}/>
          <span style={{fontSize:11,color:"#4a5a7a"}}>{workingCount} working · {restCount} rest</span>
        </div>
      </div>

      {/* Day navigator */}
      <div style={{padding:"10px 24px 0"}}><DayNavigator currentDate={currentDate} setCurrentDate={setCurrentDate}/></div>

      {/* Nav tabs */}
      <div style={{display:"flex",background:"#0a0e1a",borderBottom:"1px solid #1e2740",padding:"0 24px",marginTop:10}}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setMainTab(t.id)} style={{padding:"11px 16px",fontSize:12,fontWeight:700,background:"none",border:"none",cursor:"pointer",color:mainTab===t.id?"#3b6cf7":"#4a5a7a",borderBottom:mainTab===t.id?"2px solid #3b6cf7":"2px solid transparent"}}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{padding:"20px 24px",maxWidth:1320}}>
        {mainTab==="staff"      && <StaffView staff={staff} setStaff={setStaff} contractTypes={contractTypes}/>}
        {mainTab==="flights"    && <FlightsView flights={dayFlights} setFlights={setDayFlights} tuiStandards={tuiStandards} currentDate={currentDate} baseKpi={baseKpi}/>}
        {mainTab==="schedule"   && <ScheduleView flights={dayFlights} staff={staff} allocations={dayAllocs} setAllocations={setDayAllocs} tuiStandards={tuiStandards} baseKpi={baseKpi} currentDate={currentDate} hourlyRate={hourlyRate} contractTypes={contractTypes}/>}
        {mainTab==="worksheets" && <WorksheetsView flights={dayFlights} staff={staff} allocations={dayAllocs} tuiStandards={tuiStandards} baseKpi={baseKpi} currentDate={currentDate} contractTypes={contractTypes}/>}
        {mainTab==="settings"   && <SettingsView tuiStandards={tuiStandards} setTuiStandards={setTuiStandards} baseKpi={baseKpi} setBaseKpi={setBaseKpi} hourlyRate={hourlyRate} setHourlyRate={setHourlyRate} contractTypes={contractTypes} setContractTypes={setContractTypes}/>}
      </div>
    </div>
  );
}
