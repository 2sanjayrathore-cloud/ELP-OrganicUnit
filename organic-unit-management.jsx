import { useState, useEffect, useMemo } from "react";

// ═══════════════════════════════════════════════════════════════
//  CONSTANTS & CONFIG
// ═══════════════════════════════════════════════════════════════
const ISSUE_DAYS = 5;
const ISSUE_MS = ISSUE_DAYS * 24 * 60 * 60 * 1000;
const DEFAULT_PWD = "Organic@COA2024";
const SK = { E: "coa_organic_equipment", I: "coa_organic_issues", P: "coa_organic_pwd" };

const G = {
  g900:"#14532d",g800:"#166534",g700:"#15803d",g600:"#16a34a",g500:"#22c55e",
  g200:"#bbf7d0",g100:"#dcfce7",g50:"#f0fdf4",
  r600:"#dc2626",r100:"#fee2e2",
  a600:"#d97706",a100:"#fef3c7",
  b700:"#1d4ed8",b100:"#dbeafe",
  gray900:"#0f172a",gray700:"#374151",gray500:"#6b7280",gray300:"#d1d5db",gray100:"#f1f5f9",
  white:"#ffffff"
};

const CAT_ICON = {"Drum 200L":"🛢️","Drum 100L":"🛢️","Drum 50L":"🛢️","Drum 20L":"🛢️","Ghamela":"🪣"};
const CAT_CHIP = {
  "Drum 200L":{bg:"#dbeafe",tx:"#1d4ed8"},
  "Drum 100L":{bg:"#e0f2fe",tx:"#0369a1"},
  "Drum 50L": {bg:"#ccfbf1",tx:"#0f766e"},
  "Drum 20L": {bg:"#dcfce7",tx:"#15803d"},
  "Ghamela":  {bg:"#fef3c7",tx:"#92400e"},
};
const ALL_CATS = ["All","Drum 200L","Drum 100L","Drum 50L","Drum 20L","Ghamela"];

// ═══════════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════════
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function pad(n) { return String(n).padStart(2,"0"); }
function fmt(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  return d.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) + " " +
    d.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
}
function fmtDate(ts) {
  if (!ts) return "—";
  return new Date(ts).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
}
function remaining(dueAt) {
  const diff = dueAt - Date.now();
  if (diff <= 0) return { str:"Overdue!", color:G.r600, overdue:true };
  const d = Math.floor(diff/86400000), h = Math.floor((diff%86400000)/3600000), m = Math.floor((diff%3600000)/60000);
  return { str:`${d}d ${h}h ${m}m`, color: d>=2?G.g700:d>=1?G.a600:G.r600, overdue:false };
}

// ═══════════════════════════════════════════════════════════════
//  SEED DATA — 20 items
// ═══════════════════════════════════════════════════════════════
const SEED = [
  ...[1,2,3,4].map(i=>{const no=pad(i);return{id:`D200L-${no}`,name:"ELP-Organic",model:"D-200L",no,category:"Drum 200L",capacity:"200 Litres",condition:"Good",notes:""};}),
  ...[1,2,3,4].map(i=>{const no=pad(i);return{id:`D100L-${no}`,name:"ELP-Organic",model:"D-100L",no,category:"Drum 100L",capacity:"100 Litres",condition:"Good",notes:""};}),
  ...[1,2,3,4].map(i=>{const no=pad(i);return{id:`D50L-${no}`, name:"ELP-Organic",model:"D-50L", no,category:"Drum 50L", capacity:"50 Litres", condition:"Good",notes:""};}),
  ...[1,2,3,4].map(i=>{const no=pad(i);return{id:`D20L-${no}`, name:"ELP-Organic",model:"D-20L", no,category:"Drum 20L", capacity:"20 Litres", condition:"Good",notes:""};}),
  ...[1,2,3,4].map(i=>{const no=pad(i);return{id:`GH-${no}`,   name:"ELP-Organic",model:`D-${no}`,no,category:"Ghamela",  capacity:"—",          condition:"Good",notes:""};}),
];

// ═══════════════════════════════════════════════════════════════
//  STORAGE
// ═══════════════════════════════════════════════════════════════
async function ss(k,v){try{if(window.storage)await window.storage.set(k,JSON.stringify(v));}catch(_){}}
async function sl(k){try{if(!window.storage)return null;const r=await window.storage.get(k);return r?JSON.parse(r.value):null;}catch(_){return null;}}

// ═══════════════════════════════════════════════════════════════
//  SHARED MICRO-COMPONENTS
// ═══════════════════════════════════════════════════════════════
function Toast({msg,type}){
  return(
    <div style={{position:"fixed",top:18,right:18,zIndex:9999,
      background:type==="error"?G.r600:G.g700,color:"white",
      padding:"12px 20px",borderRadius:14,boxShadow:"0 10px 40px rgba(0,0,0,.25)",
      fontWeight:700,fontSize:14,maxWidth:380,display:"flex",alignItems:"center",gap:8}}>
      <span>{type==="error"?"⚠️":"✅"}</span><span>{msg}</span>
    </div>
  );
}

function Lbl({label,error,children}){
  return(
    <div>
      <label style={{display:"block",fontSize:11,fontWeight:800,color:G.gray700,marginBottom:4,letterSpacing:0.3}}>{label}</label>
      {children}
      {error&&<p style={{color:G.r600,fontSize:11,marginTop:3}}>⚠ {error}</p>}
    </div>
  );
}

const INP = {
  width:"100%",border:`1.5px solid ${G.gray300}`,borderRadius:9,
  padding:"8px 12px",fontSize:13,outline:"none",background:G.white,
  boxSizing:"border-box",fontFamily:"inherit",transition:"border 0.2s"
};

function StatCard({icon,label,value,bg,color}){
  return(
    <div style={{background:bg,borderRadius:14,padding:"14px 18px",display:"flex",alignItems:"center",gap:12,border:`1px solid ${color}22`}}>
      <span style={{fontSize:26}}>{icon}</span>
      <div>
        <div style={{fontSize:24,fontWeight:900,color,lineHeight:1}}>{value}</div>
        <div style={{fontSize:11,color,opacity:.8,fontWeight:700,marginTop:2}}>{label}</div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  EQUIPMENT CARD (Public)
// ═══════════════════════════════════════════════════════════════
function EqCard({item,issue,onIssue,onReturnReq}){
  const [hov,setHov]=useState(false);
  const issued=!!issue;
  const rem=issued?remaining(issue.dueAt):null;
  const cc=CAT_CHIP[item.category]||{bg:G.gray100,tx:G.gray700};

  return(
    <div style={{
      background:G.white,borderRadius:18,overflow:"hidden",
      border:`2px solid ${issued?(rem?.overdue?"#fca5a5":"#fdba74"):"#86efac"}`,
      boxShadow:hov?"0 12px 32px rgba(0,0,0,.14)":"0 3px 14px rgba(0,0,0,.06)",
      transform:hov?"translateY(-3px)":"",transition:"all .2s",cursor:"default"
    }} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}>
      {/* Card Header */}
      <div style={{background:issued?(rem?.overdue?"#fff5f5":"#fffbeb"):G.g50,padding:"14px 16px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <div>
            <span style={{background:cc.bg,color:cc.tx,fontSize:10,fontWeight:800,padding:"2px 9px",borderRadius:999,letterSpacing:.5,display:"inline-block",marginBottom:5,textTransform:"uppercase"}}>
              {item.category}
            </span>
            <div style={{fontWeight:900,fontSize:16,color:G.gray900}}>{item.name}</div>
            <div style={{fontFamily:"'Courier New',monospace",fontSize:13,color:G.gray700,marginTop:2}}>
              {item.model} — No.{item.no}
            </div>
          </div>
          <span style={{fontSize:30,lineHeight:1}}>{CAT_ICON[item.category]||"📦"}</span>
        </div>
      </div>

      {/* Card Body */}
      <div style={{padding:"12px 16px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <span style={{
            display:"inline-flex",alignItems:"center",gap:4,
            fontSize:11,fontWeight:800,padding:"4px 11px",borderRadius:999,
            background:issued?(rem?.overdue?G.r100:"#ffedd5"):G.g100,
            color:issued?(rem?.overdue?G.r600:"#c2410c"):G.g700
          }}>
            {issued?(rem?.overdue?"⚠️ Overdue":"🔴 Issued"):"✅ Available"}
          </span>
          {item.capacity!=="—"&&(
            <span style={{fontSize:11,color:"#9ca3af",background:G.gray100,padding:"3px 9px",borderRadius:7,fontWeight:600}}>{item.capacity}</span>
          )}
        </div>

        {issued&&issue&&(
          <div style={{background:G.gray100,borderRadius:10,padding:"10px 12px",marginBottom:10,fontSize:12}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:8,marginBottom:4}}>
              <span style={{color:G.gray700}}><b>Group:</b> {issue.groupNo}</span>
              <span style={{color:G.gray700}}><b>Sem:</b> {issue.semester}</span>
            </div>
            <div style={{color:G.gray700,marginBottom:5}}><b>Student:</b> {issue.studentName}</div>
            <div style={{fontWeight:800,color:rem?.color,fontSize:13}}>⏱ {rem?.str} remaining</div>
            <div style={{color:"#9ca3af",fontSize:11,marginTop:3}}>Due: {fmt(issue.dueAt)}</div>
          </div>
        )}

        {item.condition!=="Good"&&(
          <div style={{fontSize:11,color:item.condition==="Fair"?G.a600:G.r600,marginBottom:8,textAlign:"center",fontWeight:700}}>
            ⚠ Condition: {item.condition}
          </div>
        )}

        {!issued?(
          <button onClick={onIssue} style={{
            width:"100%",background:`linear-gradient(135deg,${G.g700},${G.g600})`,
            color:"white",border:"none",borderRadius:11,padding:"10px",
            fontWeight:800,fontSize:13,cursor:"pointer",letterSpacing:.3
          }}>📋 Issue This Item</button>
        ):(
          <button onClick={()=>onReturnReq(issue)} style={{
            width:"100%",background:"#475569",color:"white",border:"none",
            borderRadius:11,padding:"10px",fontWeight:700,fontSize:13,cursor:"pointer"
          }}>↩ Return Early</button>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ISSUE MODAL
// ═══════════════════════════════════════════════════════════════
function IssueModal({item,onClose,onSubmit}){
  const blank={studentName:"",enrollmentNo:"",groupNo:"",phone:"",email:"",semester:"",section:"",supervisor:"",purpose:""};
  const [form,setForm]=useState(blank);
  const [errs,setErrs]=useState({});
  const f=(k,v)=>setForm(p=>({...p,[k]:v}));
  const dueStr=fmt(Date.now()+ISSUE_MS);

  function validate(){
    const e={};
    if(!form.studentName.trim())e.studentName="Student name is required";
    if(!form.enrollmentNo.trim())e.enrollmentNo="Enrollment number is required";
    if(!form.groupNo.trim())e.groupNo="Group number is required";
    if(!form.phone.trim())e.phone="Phone number is required";
    else if(!/^\d{10}$/.test(form.phone))e.phone="Enter valid 10-digit number";
    if(!form.semester)e.semester="Please select semester";
    return e;
  }
  function submit(){
    const e=validate();
    if(Object.keys(e).length){setErrs(e);return;}
    onSubmit(form);
  }

  const SEMS=["1st","2nd","3rd","4th","5th","6th","7th","8th"];

  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",backdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:16}}>
      <div style={{background:G.white,borderRadius:22,width:"100%",maxWidth:560,maxHeight:"93vh",overflowY:"auto",boxShadow:"0 30px 80px rgba(0,0,0,.35)"}}>
        {/* Modal Header */}
        <div style={{background:`linear-gradient(135deg,${G.g800},${G.g600})`,padding:"20px 24px",borderRadius:"22px 22px 0 0",color:"white"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <div style={{fontWeight:900,fontSize:19,marginBottom:3}}>📋 Issue Equipment</div>
              <div style={{opacity:.85,fontSize:14}}>{item.name} — {item.model} No.{item.no} <span style={{background:"rgba(255,255,255,.2)",padding:"1px 8px",borderRadius:999,fontSize:11}}>({item.category})</span></div>
              <div style={{marginTop:10,background:"rgba(255,255,255,.18)",borderRadius:9,padding:"7px 14px",fontSize:12,display:"inline-block"}}>
                📅 Issue Period: <b>{ISSUE_DAYS} days</b> &nbsp;|&nbsp; Due By: <b>{dueStr}</b>
              </div>
            </div>
            <button onClick={onClose} style={{background:"rgba(255,255,255,.2)",border:"none",color:"white",width:34,height:34,borderRadius:9,cursor:"pointer",fontSize:18,fontWeight:900}}>✕</button>
          </div>
        </div>

        <div style={{padding:"20px 24px"}}>
          <div style={{fontSize:10,fontWeight:800,color:"#9ca3af",letterSpacing:1,textTransform:"uppercase",marginBottom:12}}>👤 Student Information</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
            <Lbl label="Student Name *" error={errs.studentName}>
              <input style={{...INP,borderColor:errs.studentName?G.r600:""}} placeholder="Full name" value={form.studentName} onChange={e=>f("studentName",e.target.value)}/>
            </Lbl>
            <Lbl label="Enrollment No. *" error={errs.enrollmentNo}>
              <input style={{...INP,borderColor:errs.enrollmentNo?G.r600:""}} placeholder="e.g. 22AGRONOMY001" value={form.enrollmentNo} onChange={e=>f("enrollmentNo",e.target.value)}/>
            </Lbl>
            <Lbl label="Group No. *" error={errs.groupNo}>
              <input style={{...INP,borderColor:errs.groupNo?G.r600:""}} placeholder="e.g. G-05 / AG-3B" value={form.groupNo} onChange={e=>f("groupNo",e.target.value)}/>
            </Lbl>
            <Lbl label="Phone Number *" error={errs.phone}>
              <input style={{...INP,borderColor:errs.phone?G.r600:""}} placeholder="10-digit mobile number" maxLength={10} value={form.phone} onChange={e=>f("phone",e.target.value.replace(/\D/g,""))}/>
            </Lbl>
            <Lbl label="Email Address (Optional)">
              <input style={INP} type="email" placeholder="student@email.com" value={form.email} onChange={e=>f("email",e.target.value)}/>
            </Lbl>
            <Lbl label="Semester *" error={errs.semester}>
              <select style={INP} value={form.semester} onChange={e=>f("semester",e.target.value)}>
                <option value="">— Select Semester —</option>
                {SEMS.map(s=><option key={s} value={s}>{s} Semester</option>)}
              </select>
            </Lbl>
            <Lbl label="Section / Division">
              <input style={INP} placeholder="e.g. A, B, C" value={form.section} onChange={e=>f("section",e.target.value)}/>
            </Lbl>
            <Lbl label="Faculty Supervisor / Incharge">
              <input style={INP} placeholder="Supervisor name" value={form.supervisor} onChange={e=>f("supervisor",e.target.value)}/>
            </Lbl>
          </div>
          <Lbl label="Purpose / Activity Description">
            <textarea style={{...INP,resize:"none",minHeight:62}} placeholder="Purpose of issuance (e.g. Vermicompost preparation, BGA culture, Vermiwash production, Organic composting...)" value={form.purpose} onChange={e=>f("purpose",e.target.value)}/>
          </Lbl>

          {/* Terms */}
          <div style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:12,padding:"13px 15px",fontSize:12,color:"#92400e",margin:"16px 0 18px"}}>
            <div style={{fontWeight:800,marginBottom:6}}>📋 Terms & Conditions of Issue</div>
            <ul style={{paddingLeft:18,margin:0,lineHeight:1.9}}>
              <li>Equipment must be returned within <b>{ISSUE_DAYS} days</b> from the date of issue.</li>
              <li>The issuing group is fully responsible for safe custody and maintenance.</li>
              <li>Equipment must be returned clean and in the same condition as received.</li>
              <li>Any damage or loss must be immediately reported to the Organic Unit In-charge.</li>
              <li>Failure to return on time may restrict future access for your group.</li>
            </ul>
          </div>

          <div style={{display:"flex",gap:12}}>
            <button onClick={onClose} style={{flex:1,border:`2px solid ${G.gray300}`,background:G.white,color:G.gray700,borderRadius:12,padding:"11px",fontWeight:700,fontSize:13,cursor:"pointer"}}>Cancel</button>
            <button onClick={submit} style={{flex:2,background:`linear-gradient(135deg,${G.g800},${G.g600})`,color:"white",border:"none",borderRadius:12,padding:"11px",fontWeight:900,fontSize:14,cursor:"pointer"}}>✅ Confirm Issue</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  RETURN MODAL (Early Return by Student)
// ═══════════════════════════════════════════════════════════════
function ReturnModal({issue,onClose,onReturn}){
  const [input,setInput]=useState("");
  const [err,setErr]=useState("");
  function verify(){
    const candidates=[issue.enrollmentNo,issue.groupNo,issue.phone].map(s=>(s||"").trim().toLowerCase());
    if(candidates.includes(input.trim().toLowerCase())){
      onReturn(issue.id);onClose();
    }else{
      setErr("Verification failed. Enter your Enrollment No., Group No., or Phone Number to confirm.");
    }
  }
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",backdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:16}}>
      <div style={{background:G.white,borderRadius:22,width:"100%",maxWidth:440,boxShadow:"0 30px 80px rgba(0,0,0,.35)"}}>
        <div style={{background:"linear-gradient(135deg,#1e3a5f,#1d4ed8)",padding:"18px 22px",borderRadius:"22px 22px 0 0",color:"white"}}>
          <div style={{fontWeight:900,fontSize:17}}>↩ Early Return Request</div>
          <div style={{opacity:.8,fontSize:13,marginTop:3}}>{issue.equipmentDisplay}</div>
          <div style={{opacity:.65,fontSize:12,marginTop:2}}>Issued by: {issue.studentName} | Group: {issue.groupNo}</div>
        </div>
        <div style={{padding:"20px 22px"}}>
          <div style={{background:"#eff6ff",border:"1px solid #bfdbfe",borderRadius:10,padding:"12px 14px",fontSize:13,color:"#1d4ed8",marginBottom:16}}>
            <div style={{fontWeight:800,marginBottom:4}}>🔒 Identity Verification Required</div>
            <div>To confirm early return, please enter your Enrollment No., Group No., or registered Phone Number.</div>
          </div>
          <Lbl label="Verify Your Identity" error={err}>
            <input style={{...INP,borderColor:err?G.r600:"",fontSize:14,padding:"10px 14px"}} placeholder="Enrollment No. / Group No. / Phone" value={input} onChange={e=>{setInput(e.target.value);setErr("");}} onKeyDown={e=>e.key==="Enter"&&verify()}/>
          </Lbl>
          <div style={{display:"flex",gap:10,marginTop:16}}>
            <button onClick={onClose} style={{flex:1,border:`2px solid ${G.gray300}`,background:G.white,color:G.gray700,borderRadius:11,padding:"10px",fontWeight:700,cursor:"pointer"}}>Cancel</button>
            <button onClick={verify} style={{flex:1,background:"#1d4ed8",color:"white",border:"none",borderRadius:11,padding:"10px",fontWeight:900,cursor:"pointer"}}>↩ Confirm Return</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ADMIN LOGIN
// ═══════════════════════════════════════════════════════════════
function AdminLogin({onLogin,onBack}){
  const [pwd,setPwd]=useState("");
  const [err,setErr]=useState("");
  function attempt(){
    onLogin(pwd,(ok)=>{if(!ok)setErr("Incorrect password. Please try again.");});
  }
  return(
    <div style={{minHeight:"100vh",background:`linear-gradient(135deg,${G.g900} 0%,#1a3a2a 50%,#0f2d1e 100%)`,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:G.white,borderRadius:22,width:"100%",maxWidth:420,boxShadow:"0 32px 80px rgba(0,0,0,.45)"}}>
        <div style={{background:`linear-gradient(135deg,${G.g800},${G.g600})`,padding:"30px 28px",borderRadius:"22px 22px 0 0",textAlign:"center",color:"white"}}>
          <div style={{fontSize:50,marginBottom:10}}>🔐</div>
          <div style={{fontWeight:900,fontSize:22,marginBottom:4}}>Admin Login</div>
          <div style={{opacity:.8,fontSize:13}}>Organic Unit Management System</div>
          <div style={{opacity:.6,fontSize:12,marginTop:2}}>College of Agriculture, Balaghat | JNKVV</div>
        </div>
        <div style={{padding:"26px 28px"}}>
          <Lbl label="Admin Password">
            <input type="password" style={{...INP,fontSize:15,padding:"12px 14px",borderWidth:2,borderColor:err?G.r600:G.gray300}}
              placeholder="Enter admin password" value={pwd}
              onChange={e=>{setPwd(e.target.value);setErr("");}}
              onKeyDown={e=>e.key==="Enter"&&attempt()}/>
          </Lbl>
          {err&&<div style={{background:G.r100,border:"1px solid #fca5a5",borderRadius:9,padding:"9px 13px",fontSize:12,color:G.r600,marginTop:8,fontWeight:700}}>⚠️ {err}</div>}
          <div style={{background:G.g50,border:"1px solid #86efac",borderRadius:9,padding:"11px 13px",fontSize:12,color:G.g800,margin:"14px 0",fontWeight:600}}>
            🔑 Default Password:&nbsp;
            <code style={{background:G.g100,padding:"1px 7px",borderRadius:5,fontFamily:"monospace",fontSize:12}}>Organic@COA2024</code>
          </div>
          <button onClick={attempt} style={{width:"100%",background:`linear-gradient(135deg,${G.g800},${G.g600})`,color:"white",border:"none",borderRadius:13,padding:"13px",fontWeight:900,fontSize:15,cursor:"pointer",marginBottom:10}}>
            Login to Dashboard
          </button>
          <button onClick={onBack} style={{width:"100%",background:"none",border:`2px solid ${G.gray300}`,color:G.gray500,borderRadius:13,padding:"10px",fontWeight:700,cursor:"pointer",fontSize:13}}>
            ← Back to Equipment List
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ADMIN — OVERVIEW TAB
// ═══════════════════════════════════════════════════════════════
function OverviewTab({equipment,issues,activeIssues,issuedSet}){
  const overdue=activeIssues.filter(i=>i.dueAt<Date.now());
  const returned=issues.filter(i=>i.status!=="active");
  const catStats=["Drum 200L","Drum 100L","Drum 50L","Drum 20L","Ghamela"].map(cat=>{
    const items=equipment.filter(e=>e.category===cat);
    const iss=items.filter(e=>issuedSet.has(e.id)).length;
    return{cat,total:items.length,issued:iss,available:items.length-iss};
  });
  const TH={padding:"10px 14px",textAlign:"left",fontSize:11,fontWeight:800,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5,background:"#f9fafb",borderBottom:`2px solid ${G.gray300}`,whiteSpace:"nowrap"};
  const TD={padding:"10px 14px",fontSize:13,color:G.gray700,borderBottom:`1px solid #f3f4f6`};

  return(
    <div style={{display:"flex",flexDirection:"column",gap:22}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:12}}>
        <StatCard icon="📦" label="Total Equipment" value={equipment.length} bg="#eff6ff" color="#1d4ed8"/>
        <StatCard icon="✅" label="Available Now" value={equipment.length-issuedSet.size} bg={G.g50} color={G.g700}/>
        <StatCard icon="🔴" label="Currently Issued" value={issuedSet.size} bg="#fff7ed" color="#c2410c"/>
        <StatCard icon="⚠️" label="Overdue Returns" value={overdue.length} bg={G.r100} color={G.r600}/>
        <StatCard icon="📊" label="Total Issues (All Time)" value={issues.length} bg="#faf5ff" color="#7c3aed"/>
        <StatCard icon="✔️" label="Completed Returns" value={returned.length} bg={G.g50} color={G.g700}/>
      </div>

      {/* Category Breakdown */}
      <div style={{background:G.white,borderRadius:16,border:`1px solid ${G.gray300}`,overflow:"hidden"}}>
        <div style={{padding:"13px 18px",borderBottom:`1px solid ${G.gray300}`,background:G.g50}}>
          <div style={{fontWeight:900,fontSize:15,color:G.g800}}>📊 Equipment Status by Category</div>
        </div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>{["Category","Total","Available","Issued","Utilisation"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
            <tbody>
              {catStats.map((r,i)=>(
                <tr key={r.cat} style={{background:i%2?"#fafafa":G.white}}>
                  <td style={TD}><span style={{marginRight:6,fontSize:16}}>{CAT_ICON[r.cat]}</span>{r.cat}</td>
                  <td style={{...TD,fontWeight:800,textAlign:"center"}}>{r.total}</td>
                  <td style={{...TD,textAlign:"center"}}><span style={{background:G.g100,color:G.g700,padding:"2px 10px",borderRadius:999,fontWeight:700,fontSize:12}}>{r.available}</span></td>
                  <td style={{...TD,textAlign:"center"}}><span style={{background:r.issued>0?G.r100:G.gray100,color:r.issued>0?G.r600:"#9ca3af",padding:"2px 10px",borderRadius:999,fontWeight:700,fontSize:12}}>{r.issued}</span></td>
                  <td style={TD}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <div style={{flex:1,background:"#e5e7eb",borderRadius:999,height:9,overflow:"hidden"}}>
                        <div style={{width:`${r.total?Math.round(r.issued/r.total*100):0}%`,height:"100%",background:r.issued>0?G.r600:G.g200,borderRadius:999,transition:"width .5s"}}/>
                      </div>
                      <span style={{fontSize:12,color:G.gray500,fontWeight:700,minWidth:36}}>{r.total?Math.round(r.issued/r.total*100):0}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Current Issues summary */}
      {activeIssues.length>0&&(
        <div style={{background:G.white,borderRadius:16,border:`1px solid ${G.gray300}`,overflow:"hidden"}}>
          <div style={{padding:"13px 18px",borderBottom:`1px solid ${G.gray300}`,background:"#fffbeb"}}>
            <div style={{fontWeight:900,fontSize:15,color:"#92400e"}}>🔴 Currently Issued Items ({activeIssues.length})</div>
          </div>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
              <thead><tr>{["Equipment","Group","Student Name","Enrollment No.","Phone","Issued At","Due At","Time Left"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
              <tbody>
                {activeIssues.map((iss,i)=>{
                  const rem=remaining(iss.dueAt);
                  return(
                    <tr key={iss.id} style={{background:rem.overdue?"#fff5f5":i%2?"#fafafa":G.white}}>
                      <td style={{...TD,fontWeight:700}}>{iss.equipmentDisplay}</td>
                      <td style={TD}><span style={{background:G.b100,color:G.b700,padding:"2px 9px",borderRadius:999,fontWeight:800,fontSize:12}}>{iss.groupNo}</span></td>
                      <td style={TD}>{iss.studentName}</td>
                      <td style={{...TD,fontFamily:"monospace",fontSize:12}}>{iss.enrollmentNo}</td>
                      <td style={TD}>{iss.phone}</td>
                      <td style={{...TD,fontSize:11,color:"#9ca3af",whiteSpace:"nowrap"}}>{fmt(iss.issuedAt)}</td>
                      <td style={{...TD,fontSize:11,color:"#9ca3af",whiteSpace:"nowrap"}}>{fmt(iss.dueAt)}</td>
                      <td style={{...TD,fontWeight:800,color:rem.color,whiteSpace:"nowrap"}}>{rem.str}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ADMIN — EQUIPMENT TAB
// ═══════════════════════════════════════════════════════════════
function EquipmentTab({equipment,issuedSet,onAdd,onEdit,onDelete}){
  const blank={name:"ELP-Organic",model:"",no:"",category:"Drum 200L",capacity:"",condition:"Good",notes:""};
  const [showAdd,setShowAdd]=useState(false);
  const [form,setForm]=useState(blank);
  const [editId,setEditId]=useState(null);
  const [editForm,setEditForm]=useState({});
  const [delConf,setDelConf]=useState(null);
  const [search,setSearch]=useState("");
  const CATS=["Drum 200L","Drum 100L","Drum 50L","Drum 20L","Ghamela","Other"];
  const CONDS=["Good","Fair","Poor"];
  const f=(k,v)=>setForm(p=>({...p,[k]:v}));
  const ef=(k,v)=>setEditForm(p=>({...p,[k]:v}));

  const filtered=equipment.filter(e=>!search||[e.name,e.model,e.no,e.category,e.notes].some(v=>(v||"").toLowerCase().includes(search.toLowerCase())));

  function submitAdd(){
    if(!form.model.trim()||!form.no.trim()){return;}
    onAdd({...form});setForm(blank);setShowAdd(false);
  }
  function saveEdit(){onEdit(editId,editForm);setEditId(null);}

  const TH={padding:"10px 14px",textAlign:"left",fontSize:11,fontWeight:800,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5,background:"#f9fafb",borderBottom:`2px solid ${G.gray300}`,whiteSpace:"nowrap"};
  const TD={padding:"9px 14px",fontSize:13,color:G.gray700,borderBottom:`1px solid #f3f4f6`,verticalAlign:"middle"};
  const si={...INP,padding:"5px 9px",fontSize:12};

  return(
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
        <input style={{...INP,maxWidth:280,padding:"9px 14px"}} placeholder="🔍 Search equipment..." value={search} onChange={e=>setSearch(e.target.value)}/>
        <button onClick={()=>setShowAdd(!showAdd)} style={{background:`linear-gradient(135deg,${G.g700},${G.g600})`,color:"white",border:"none",borderRadius:10,padding:"9px 18px",fontWeight:800,cursor:"pointer",fontSize:13}}>
          ➕ Add New Equipment
        </button>
      </div>

      {showAdd&&(
        <div style={{background:G.g50,border:`2px solid #86efac`,borderRadius:16,padding:"18px 20px"}}>
          <div style={{fontWeight:900,color:G.g800,marginBottom:14,fontSize:15}}>Add New Equipment Item</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(155px,1fr))",gap:12}}>
            {[{l:"Item Name",k:"name",p:"ELP-Organic"},{l:"Model Code *",k:"model",p:"e.g. D-200L"},{l:"Item Number *",k:"no",p:"e.g. 05"},{l:"Capacity",k:"capacity",p:"e.g. 200 Litres"}].map(({l,k,p})=>(
              <Lbl key={k} label={l}>
                <input style={INP} placeholder={p} value={form[k]} onChange={e=>f(k,e.target.value)}/>
              </Lbl>
            ))}
            <Lbl label="Category *">
              <select style={INP} value={form.category} onChange={e=>f("category",e.target.value)}>
                {CATS.map(c=><option key={c}>{c}</option>)}
              </select>
            </Lbl>
            <Lbl label="Condition">
              <select style={INP} value={form.condition} onChange={e=>f("condition",e.target.value)}>
                {CONDS.map(c=><option key={c}>{c}</option>)}
              </select>
            </Lbl>
          </div>
          <div style={{marginTop:10}}>
            <Lbl label="Notes (Optional)">
              <input style={INP} placeholder="Any special notes about this item" value={form.notes} onChange={e=>f("notes",e.target.value)}/>
            </Lbl>
          </div>
          <div style={{display:"flex",gap:10,marginTop:14}}>
            <button onClick={()=>{setShowAdd(false);setForm(blank);}} style={{flex:1,border:`2px solid ${G.gray300}`,background:G.white,color:G.gray700,borderRadius:10,padding:"9px",fontWeight:700,cursor:"pointer"}}>Cancel</button>
            <button onClick={submitAdd} style={{flex:2,background:G.g700,color:"white",border:"none",borderRadius:10,padding:"9px",fontWeight:900,cursor:"pointer"}}>✅ Add Equipment</button>
          </div>
        </div>
      )}

      <div style={{background:G.white,borderRadius:16,border:`1px solid ${G.gray300}`,overflow:"hidden"}}>
        <div style={{padding:"11px 16px",borderBottom:`1px solid ${G.gray300}`,display:"flex",justifyContent:"space-between",alignItems:"center",background:"#fafafa"}}>
          <span style={{fontSize:13,fontWeight:700,color:G.gray700}}>Total: {filtered.length} items</span>
          <span style={{fontSize:12,color:"#9ca3af"}}>Issued: {issuedSet.size} | Available: {equipment.length-issuedSet.size}</span>
        </div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr>{["#","Name","Model","No.","Category","Capacity","Condition","Status","Notes","Actions"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
            <tbody>
              {filtered.map((item,i)=>{
                const isIssued=issuedSet.has(item.id);
                const isEd=editId===item.id;
                return(
                  <tr key={item.id} style={{background:i%2?"#fafafa":G.white}}>
                    <td style={{...TD,color:"#d1d5db",fontSize:12}}>{i+1}</td>
                    <td style={{...TD,fontWeight:700}}>{isEd?<input style={{...si,width:110}} value={editForm.name} onChange={e=>ef("name",e.target.value)}/>:item.name}</td>
                    <td style={{...TD,fontFamily:"monospace"}}>{isEd?<input style={{...si,width:80}} value={editForm.model} onChange={e=>ef("model",e.target.value)}/>:item.model}</td>
                    <td style={{...TD,textAlign:"center"}}>{isEd?<input style={{...si,width:46,textAlign:"center"}} value={editForm.no} onChange={e=>ef("no",e.target.value)}/>:item.no}</td>
                    <td style={TD}>{isEd?<select style={{...si,width:120}} value={editForm.category} onChange={e=>ef("category",e.target.value)}>{CATS.map(c=><option key={c}>{c}</option>)}</select>:<span style={{background:CAT_CHIP[item.category]?.bg||G.gray100,color:CAT_CHIP[item.category]?.tx||G.gray700,padding:"2px 9px",borderRadius:999,fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{item.category}</span>}</td>
                    <td style={{...TD,color:"#9ca3af",fontSize:12}}>{isEd?<input style={{...si,width:90}} value={editForm.capacity} onChange={e=>ef("capacity",e.target.value)}/>:(item.capacity||"—")}</td>
                    <td style={TD}>{isEd?<select style={{...si,width:80}} value={editForm.condition} onChange={e=>ef("condition",e.target.value)}>{CONDS.map(c=><option key={c}>{c}</option>)}</select>:<span style={{background:item.condition==="Good"?G.g100:item.condition==="Fair"?G.a100:G.r100,color:item.condition==="Good"?G.g700:item.condition==="Fair"?G.a600:G.r600,padding:"2px 8px",borderRadius:999,fontSize:11,fontWeight:700}}>{item.condition}</span>}</td>
                    <td style={TD}><span style={{background:isIssued?G.r100:G.g100,color:isIssued?G.r600:G.g700,padding:"2px 8px",borderRadius:999,fontSize:11,fontWeight:700}}>{isIssued?"Issued":"Available"}</span></td>
                    <td style={{...TD,fontSize:11,color:"#9ca3af",maxWidth:120,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{isEd?<input style={{...si,width:120}} value={editForm.notes||""} onChange={e=>ef("notes",e.target.value)}/>:(item.notes||"—")}</td>
                    <td style={TD}>
                      <div style={{display:"flex",gap:5}}>
                        {isEd?(
                          <>
                            <button onClick={saveEdit} style={{background:G.g600,color:"white",border:"none",borderRadius:6,padding:"4px 10px",fontSize:12,fontWeight:800,cursor:"pointer"}}>Save</button>
                            <button onClick={()=>setEditId(null)} style={{background:"#9ca3af",color:"white",border:"none",borderRadius:6,padding:"4px 10px",fontSize:12,cursor:"pointer"}}>✕</button>
                          </>
                        ):(
                          <>
                            <button onClick={()=>{setEditId(item.id);setEditForm({...item});}} style={{background:"#3b82f6",color:"white",border:"none",borderRadius:6,padding:"4px 10px",fontSize:12,cursor:"pointer"}} title="Edit">✏️</button>
                            {delConf===item.id?(
                              <>
                                <button onClick={()=>{onDelete(item.id);setDelConf(null);}} style={{background:G.r600,color:"white",border:"none",borderRadius:6,padding:"4px 10px",fontSize:12,fontWeight:800,cursor:"pointer"}}>Yes, Delete</button>
                                <button onClick={()=>setDelConf(null)} style={{background:"#9ca3af",color:"white",border:"none",borderRadius:6,padding:"4px 8px",fontSize:12,cursor:"pointer"}}>No</button>
                              </>
                            ):(
                              <button onClick={()=>setDelConf(item.id)} style={{background:"#ef4444",color:"white",border:"none",borderRadius:6,padding:"4px 10px",fontSize:12,cursor:"pointer"}} title="Delete">🗑️</button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ADMIN — ACTIVE ISSUES TAB
// ═══════════════════════════════════════════════════════════════
function IssuesTab({activeIssues,onReturn}){
  const [retConf,setRetConf]=useState(null);
  const now=Date.now();
  const overdue=activeIssues.filter(i=>i.dueAt<now);
  const dueSoon=activeIssues.filter(i=>i.dueAt>=now&&(i.dueAt-now)<86400000);
  const TH={padding:"10px 14px",textAlign:"left",fontSize:11,fontWeight:800,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5,background:"#f9fafb",borderBottom:`2px solid ${G.gray300}`,whiteSpace:"nowrap"};
  const TD={padding:"10px 14px",fontSize:13,color:G.gray700,borderBottom:`1px solid #f3f4f6`,verticalAlign:"middle"};

  return(
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12}}>
        <StatCard icon="🔴" label="Total Active Issues" value={activeIssues.length} bg="#fff7ed" color="#c2410c"/>
        <StatCard icon="⚠️" label="Overdue Returns" value={overdue.length} bg={G.r100} color={G.r600}/>
        <StatCard icon="⏰" label="Due in 24 Hours" value={dueSoon.length} bg={G.a100} color={G.a600}/>
        <StatCard icon="✅" label="On Schedule" value={activeIssues.length-overdue.length-dueSoon.length} bg={G.g50} color={G.g700}/>
      </div>

      {activeIssues.length===0?(
        <div style={{background:G.white,borderRadius:16,padding:"52px",textAlign:"center",color:"#9ca3af",border:`1px solid ${G.gray300}`}}>
          <div style={{fontSize:50,marginBottom:12}}>✅</div>
          <div style={{fontWeight:800,fontSize:18,color:G.gray700}}>All Clear!</div>
          <div style={{marginTop:6}}>No equipment is currently issued. Everything is available.</div>
        </div>
      ):(
        <div style={{background:G.white,borderRadius:16,border:`1px solid ${G.gray300}`,overflow:"hidden"}}>
          <div style={{padding:"13px 18px",borderBottom:`1px solid ${G.gray300}`,background:"#fffbeb"}}>
            <div style={{fontWeight:900,fontSize:15,color:"#92400e"}}>Active Issue Records — {activeIssues.length} items issued</div>
          </div>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse"}}>
              <thead><tr>{["Equipment","Group","Student Name","Enrollment No.","Phone","Semester","Section","Supervisor","Purpose","Issued At","Due At","Time Left","Action"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
              <tbody>
                {activeIssues.map((iss,i)=>{
                  const rem=remaining(iss.dueAt);
                  return(
                    <tr key={iss.id} style={{background:rem.overdue?"#fff5f5":i%2?"#fafafa":G.white}}>
                      <td style={{...TD,fontWeight:700,whiteSpace:"nowrap"}}>{iss.equipmentDisplay}</td>
                      <td style={TD}><span style={{background:G.b100,color:G.b700,padding:"2px 9px",borderRadius:999,fontWeight:800,fontSize:12}}>{iss.groupNo}</span></td>
                      <td style={{...TD,whiteSpace:"nowrap"}}>{iss.studentName}</td>
                      <td style={{...TD,fontFamily:"monospace",fontSize:12}}>{iss.enrollmentNo}</td>
                      <td style={TD}>{iss.phone}</td>
                      <td style={TD}>{iss.semester}</td>
                      <td style={{...TD,color:"#9ca3af"}}>{iss.section||"—"}</td>
                      <td style={{...TD,color:"#9ca3af",whiteSpace:"nowrap"}}>{iss.supervisor||"—"}</td>
                      <td style={{...TD,maxWidth:160,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontSize:12,color:"#9ca3af"}}>{iss.purpose||"—"}</td>
                      <td style={{...TD,fontSize:11,color:"#9ca3af",whiteSpace:"nowrap"}}>{fmt(iss.issuedAt)}</td>
                      <td style={{...TD,fontSize:11,color:"#9ca3af",whiteSpace:"nowrap"}}>{fmt(iss.dueAt)}</td>
                      <td style={{...TD,fontWeight:800,color:rem.color,whiteSpace:"nowrap"}}>{rem.str}</td>
                      <td style={TD}>
                        {retConf===iss.id?(
                          <div style={{display:"flex",gap:4}}>
                            <button onClick={()=>{onReturn(iss.id);setRetConf(null);}} style={{background:G.g600,color:"white",border:"none",borderRadius:7,padding:"5px 10px",fontSize:12,fontWeight:800,cursor:"pointer"}}>✓ Yes</button>
                            <button onClick={()=>setRetConf(null)} style={{background:"#9ca3af",color:"white",border:"none",borderRadius:7,padding:"5px 8px",fontSize:12,cursor:"pointer"}}>No</button>
                          </div>
                        ):(
                          <button onClick={()=>setRetConf(iss.id)} style={{background:G.g700,color:"white",border:"none",borderRadius:9,padding:"7px 13px",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>↩ Return</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ADMIN — HISTORY TAB
// ═══════════════════════════════════════════════════════════════
function HistoryTab({issues,exportCSV}){
  const [search,setSearch]=useState("");
  const [statusF,setStatusF]=useState("all");
  const [catF,setCatF]=useState("all");

  const filtered=issues.filter(i=>{
    const ms=statusF==="all"||i.status===statusF;
    const mc=catF==="all"||i.equipmentCategory===catF;
    const mq=!search||[i.studentName,i.enrollmentNo,i.groupNo,i.equipmentDisplay,i.phone,i.purpose].some(v=>(v||"").toLowerCase().includes(search.toLowerCase()));
    return ms&&mc&&mq;
  }).sort((a,b)=>b.issuedAt-a.issuedAt);

  const SL={"active":"🔴 Active","returned":"✅ Returned","auto-returned":"⏰ Auto-Returned"};
  const SB={"active":"#ffedd5","returned":G.g100,"auto-returned":G.gray100};
  const ST={"active":"#c2410c","returned":G.g700,"auto-returned":G.gray500};
  const TH={padding:"10px 14px",textAlign:"left",fontSize:11,fontWeight:800,color:"#6b7280",textTransform:"uppercase",letterSpacing:.5,background:"#f9fafb",borderBottom:`2px solid ${G.gray300}`,whiteSpace:"nowrap"};
  const TD={padding:"9px 14px",fontSize:12,color:G.gray700,borderBottom:`1px solid #f3f4f6`,verticalAlign:"middle"};

  return(
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          <input style={{...INP,width:230,padding:"8px 14px"}} placeholder="🔍 Search records..." value={search} onChange={e=>setSearch(e.target.value)}/>
          <select style={{...INP,width:160,padding:"8px 14px"}} value={statusF} onChange={e=>setStatusF(e.target.value)}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="returned">Returned</option>
            <option value="auto-returned">Auto-Returned</option>
          </select>
          <select style={{...INP,width:155,padding:"8px 14px"}} value={catF} onChange={e=>setCatF(e.target.value)}>
            <option value="all">All Categories</option>
            {["Drum 200L","Drum 100L","Drum 50L","Drum 20L","Ghamela"].map(c=><option key={c}>{c}</option>)}
          </select>
        </div>
        <button onClick={exportCSV} style={{background:"#0f766e",color:"white",border:"none",borderRadius:10,padding:"9px 16px",fontWeight:800,cursor:"pointer",fontSize:13}}>📥 Export to CSV</button>
      </div>

      <div style={{background:G.white,borderRadius:16,border:`1px solid ${G.gray300}`,overflow:"hidden"}}>
        <div style={{padding:"11px 18px",borderBottom:`1px solid ${G.gray300}`,display:"flex",justifyContent:"space-between",alignItems:"center",background:"#fafafa"}}>
          <div style={{fontWeight:900,color:G.gray700}}>📋 Complete Issue History</div>
          <div style={{fontSize:13,color:"#9ca3af",fontWeight:700}}>{filtered.length} records</div>
        </div>
        {filtered.length===0?(
          <div style={{padding:48,textAlign:"center",color:"#9ca3af"}}>
            <div style={{fontSize:40,marginBottom:10}}>📋</div>
            <div style={{fontWeight:700}}>No records found</div>
          </div>
        ):(
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse"}}>
              <thead><tr>{["#","Equipment","Category","Group","Student Name","Enroll No.","Phone","Email","Semester","Section","Supervisor","Purpose","Issued Date","Due Date","Return Date","Status"].map(h=><th key={h} style={TH}>{h}</th>)}</tr></thead>
              <tbody>
                {filtered.map((iss,i)=>(
                  <tr key={iss.id} style={{background:i%2?"#fafafa":G.white}}>
                    <td style={{...TD,color:"#d1d5db",fontWeight:700}}>{i+1}</td>
                    <td style={{...TD,fontWeight:700,whiteSpace:"nowrap"}}>{iss.equipmentDisplay}</td>
                    <td style={TD}><span style={{background:CAT_CHIP[iss.equipmentCategory]?.bg||G.gray100,color:CAT_CHIP[iss.equipmentCategory]?.tx||G.gray700,padding:"2px 8px",borderRadius:999,fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{iss.equipmentCategory}</span></td>
                    <td style={TD}><span style={{background:G.b100,color:G.b700,padding:"2px 9px",borderRadius:999,fontWeight:800,fontSize:12}}>{iss.groupNo}</span></td>
                    <td style={{...TD,whiteSpace:"nowrap"}}>{iss.studentName}</td>
                    <td style={{...TD,fontFamily:"monospace",fontSize:11}}>{iss.enrollmentNo}</td>
                    <td style={TD}>{iss.phone}</td>
                    <td style={{...TD,fontSize:11,color:"#9ca3af"}}>{iss.email||"—"}</td>
                    <td style={TD}>{iss.semester}</td>
                    <td style={{...TD,color:"#9ca3af"}}>{iss.section||"—"}</td>
                    <td style={{...TD,color:"#9ca3af",whiteSpace:"nowrap"}}>{iss.supervisor||"—"}</td>
                    <td style={{...TD,maxWidth:150,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontSize:11,color:"#9ca3af"}} title={iss.purpose||""}>{iss.purpose||"—"}</td>
                    <td style={{...TD,fontSize:11,color:"#9ca3af",whiteSpace:"nowrap"}}>{fmtDate(iss.issuedAt)}</td>
                    <td style={{...TD,fontSize:11,color:"#9ca3af",whiteSpace:"nowrap"}}>{fmtDate(iss.dueAt)}</td>
                    <td style={{...TD,fontSize:11,color:"#9ca3af",whiteSpace:"nowrap"}}>{iss.returnedAt?fmtDate(iss.returnedAt):"—"}</td>
                    <td style={TD}><span style={{background:SB[iss.status]||G.gray100,color:ST[iss.status]||G.gray500,padding:"2px 8px",borderRadius:999,fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{SL[iss.status]||iss.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ADMIN — SETTINGS TAB
// ═══════════════════════════════════════════════════════════════
function SettingsTab({currentPwd,onChangePwd}){
  const [form,setForm]=useState({cur:"",nw:"",cf:""});
  const [msg,setMsg]=useState(null);
  const f=(k,v)=>setForm(p=>({...p,[k]:v}));

  function change(){
    if(form.cur!==currentPwd)return setMsg({t:"err",m:"Current password is incorrect."});
    if(form.nw.length<6)return setMsg({t:"err",m:"New password must be at least 6 characters."});
    if(form.nw!==form.cf)return setMsg({t:"err",m:"New passwords do not match."});
    onChangePwd(form.nw);
    setForm({cur:"",nw:"",cf:""});
    setMsg({t:"ok",m:"Password changed successfully!"});
    setTimeout(()=>setMsg(null),4000);
  }

  return(
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,maxWidth:820}}>
      <div style={{background:G.white,borderRadius:16,border:`1px solid ${G.gray300}`,padding:"22px 24px"}}>
        <div style={{fontWeight:900,fontSize:17,color:G.gray900,marginBottom:18}}>🔐 Change Admin Password</div>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {[{l:"Current Password",k:"cur"},{l:"New Password (min. 6 chars)",k:"nw"},{l:"Confirm New Password",k:"cf"}].map(({l,k})=>(
            <Lbl key={k} label={l}>
              <input type="password" style={{...INP,borderWidth:2,padding:"10px 14px"}} placeholder={`Enter ${l.toLowerCase()}`} value={form[k]} onChange={e=>f(k,e.target.value)}/>
            </Lbl>
          ))}
        </div>
        {msg&&<div style={{background:msg.t==="err"?G.r100:G.g50,border:`1px solid ${msg.t==="err"?"#fca5a5":"#86efac"}`,borderRadius:9,padding:"10px 14px",fontSize:12,color:msg.t==="err"?G.r600:G.g700,fontWeight:700,marginTop:14}}>{msg.t==="err"?"⚠️ ":"✅ "}{msg.m}</div>}
        <button onClick={change} style={{width:"100%",background:G.g700,color:"white",border:"none",borderRadius:12,padding:"12px",fontWeight:900,cursor:"pointer",marginTop:16}}>Update Password</button>
      </div>

      <div style={{background:G.white,borderRadius:16,border:`1px solid ${G.gray300}`,padding:"22px 24px"}}>
        <div style={{fontWeight:900,fontSize:17,color:G.gray900,marginBottom:16}}>ℹ️ System Information</div>
        {[
          ["System Name","Organic Unit Management System v1.0"],
          ["Institution","College of Agriculture, Balaghat"],
          ["University","JNKVV, Jabalpur, Madhya Pradesh"],
          ["Department","Agronomy — Organic Farming Unit"],
          ["Issue Duration",`${ISSUE_DAYS} Days Per Issuance`],
          ["Auto-Return Policy","Enabled — After 5 days automatically"],
          ["Early Return","Self-service with identity verification"],
          ["Total Equipment","20 items (Drums + Ghamela)"],
        ].map(([k,v])=>(
          <div key={k} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"8px 0",borderBottom:"1px solid #f3f4f6",fontSize:13,gap:8}}>
            <span style={{fontWeight:700,color:G.gray700,whiteSpace:"nowrap"}}>{k}</span>
            <span style={{color:G.gray500,textAlign:"right",fontSize:12}}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  ADMIN DASHBOARD SHELL
// ═══════════════════════════════════════════════════════════════
function AdminDashboard({equipment,issues,activeIssues,issuedSet,adminPwd,onReturn,onAdd,onEdit,onDelete,onChangePwd,onLogout,exportCSV}){
  const [tab,setTab]=useState("overview");
  const overdue=activeIssues.filter(i=>i.dueAt<Date.now()).length;
  const TABS=[
    {id:"overview",label:"📊 Overview"},
    {id:"equipment",label:"📦 Equipment"},
    {id:"issues",label:`🔴 Active Issues (${activeIssues.length})`},
    {id:"history",label:"📋 All Records"},
    {id:"settings",label:"⚙️ Settings"},
  ];
  return(
    <div style={{minHeight:"100vh",background:"#f8fafc",fontFamily:"'Segoe UI',system-ui,sans-serif"}}>
      <div style={{background:`linear-gradient(135deg,${G.g900} 0%,#1a3a2a 100%)`,color:"white"}}>
        <div style={{maxWidth:1300,margin:"0 auto",padding:"14px 20px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <span style={{fontSize:32}}>🌿</span>
              <div>
                <div style={{fontWeight:900,fontSize:18}}>Organic Unit — Admin Dashboard</div>
                <div style={{opacity:.65,fontSize:12}}>College of Agriculture, Balaghat | JNKVV Jabalpur</div>
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
              {overdue>0&&<div style={{background:G.r600,color:"white",padding:"4px 13px",borderRadius:999,fontSize:12,fontWeight:800,animation:"pulse 1.5s infinite"}}>⚠️ {overdue} Overdue</div>}
              <button onClick={exportCSV} style={{background:"rgba(255,255,255,.15)",color:"white",border:"1px solid rgba(255,255,255,.3)",borderRadius:9,padding:"7px 14px",fontSize:12,fontWeight:700,cursor:"pointer"}}>📥 Export CSV</button>
              <button onClick={onLogout} style={{background:"rgba(220,38,38,.6)",color:"white",border:"none",borderRadius:9,padding:"7px 14px",fontSize:12,fontWeight:700,cursor:"pointer"}}>🚪 Logout</button>
            </div>
          </div>
        </div>
        <div style={{maxWidth:1300,margin:"0 auto",padding:"0 20px",display:"flex",gap:2,flexWrap:"wrap"}}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              background:tab===t.id?"white":"transparent",
              color:tab===t.id?G.g800:"rgba(255,255,255,.7)",
              border:"none",borderRadius:"10px 10px 0 0",padding:"10px 18px",
              fontSize:13,fontWeight:700,cursor:"pointer",transition:"all .2s",whiteSpace:"nowrap"
            }}>{t.label}</button>
          ))}
        </div>
      </div>
      <div style={{maxWidth:1300,margin:"0 auto",padding:"22px 20px"}}>
        {tab==="overview"&&<OverviewTab equipment={equipment} issues={issues} activeIssues={activeIssues} issuedSet={issuedSet}/>}
        {tab==="equipment"&&<EquipmentTab equipment={equipment} issuedSet={issuedSet} onAdd={onAdd} onEdit={onEdit} onDelete={onDelete}/>}
        {tab==="issues"&&<IssuesTab activeIssues={activeIssues} onReturn={onReturn}/>}
        {tab==="history"&&<HistoryTab issues={issues} exportCSV={exportCSV}/>}
        {tab==="settings"&&<SettingsTab currentPwd={adminPwd} onChangePwd={onChangePwd}/>}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════════════
export default function App(){
  const [equipment,setEquipment]=useState([]);
  const [issues,setIssues]=useState([]);
  const [adminPwd,setAdminPwd]=useState(DEFAULT_PWD);
  const [view,setView]=useState("home"); // home | login | admin
  const [loading,setLoading]=useState(true);
  const [issueModal,setIssueModal]=useState(null);
  const [returnModal,setReturnModal]=useState(null);
  const [toast,setToast]=useState(null);
  const [filterCat,setFilterCat]=useState("All");
  const [searchQ,setSearchQ]=useState("");

  // ── Init from storage
  useEffect(()=>{
    (async()=>{
      const [eq,is,pw]=await Promise.all([sl(SK.E),sl(SK.I),sl(SK.P)]);
      const loadEq=eq||SEED;
      if(!eq)await ss(SK.E,SEED);
      if(!pw)await ss(SK.P,DEFAULT_PWD);
      setEquipment(loadEq);
      setIssues(is||[]);
      setAdminPwd(pw||DEFAULT_PWD);
      setLoading(false);
    })();
  },[]);

  // ── Auto-expire every minute
  useEffect(()=>{
    if(loading)return;
    const check=()=>{
      const now=Date.now();
      setIssues(prev=>{
        let changed=false;
        const up=prev.map(i=>{
          if(i.status==="active"&&i.dueAt<now){changed=true;return{...i,status:"auto-returned",returnedAt:i.dueAt};}
          return i;
        });
        if(changed)ss(SK.I,up);
        return changed?up:prev;
      });
    };
    check();
    const t=setInterval(check,60000);
    return()=>clearInterval(t);
  },[loading]);

  const notify=(msg,type="success")=>{setToast({msg,type});setTimeout(()=>setToast(null),3500);};
  const activeIssues=useMemo(()=>issues.filter(i=>i.status==="active"),[issues]);
  const issuedSet=useMemo(()=>new Set(activeIssues.map(i=>i.equipmentId)),[activeIssues]);

  const filteredEq=useMemo(()=>equipment.filter(e=>{
    const mc=filterCat==="All"||e.category===filterCat;
    const mq=!searchQ||[e.name,e.model,e.no,e.category].some(v=>v.toLowerCase().includes(searchQ.toLowerCase()));
    return mc&&mq;
  }),[equipment,filterCat,searchQ]);

  async function handleIssue(formData){
    const item=issueModal;
    const iss={
      id:uid(),equipmentId:item.id,
      equipmentDisplay:`${item.name} ${item.model} No.${item.no}`,
      equipmentCategory:item.category,
      ...formData,
      issuedAt:Date.now(),dueAt:Date.now()+ISSUE_MS,
      returnedAt:null,status:"active"
    };
    const up=[...issues,iss];
    setIssues(up);await ss(SK.I,up);
    setIssueModal(null);
    notify(`${iss.equipmentDisplay} issued to Group ${formData.groupNo} ✅`);
  }

  async function handleReturn(issueId){
    const up=issues.map(i=>i.id===issueId?{...i,status:"returned",returnedAt:Date.now()}:i);
    setIssues(up);await ss(SK.I,up);
    setReturnModal(null);
    notify("Equipment returned successfully ✅");
  }

  async function handleAddEq(data){
    const up=[...equipment,{...data,id:uid(),addedAt:Date.now()}];
    setEquipment(up);await ss(SK.E,up);
    notify(`${data.model} No.${data.no} added to inventory`);
  }

  async function handleEditEq(id,data){
    const up=equipment.map(e=>e.id===id?{...e,...data}:e);
    setEquipment(up);await ss(SK.E,up);
    notify("Equipment record updated");
  }

  async function handleDeleteEq(id){
    if(issuedSet.has(id)){notify("Cannot delete — item is currently issued","error");return;}
    const up=equipment.filter(e=>e.id!==id);
    setEquipment(up);await ss(SK.E,up);
    notify("Equipment removed from inventory");
  }

  async function handleChangePwd(newPwd){
    setAdminPwd(newPwd);await ss(SK.P,newPwd);
    notify("Admin password changed successfully");
  }

  function handleAdminLogin(pwd,cb){
    if(pwd===adminPwd){setView("admin");cb(true);}else cb(false);
  }

  function exportCSV(){
    const H=["Issue ID","Equipment","Category","Student Name","Enrollment No","Group No","Phone","Email","Semester","Section","Faculty Supervisor","Purpose","Issued At","Due At","Returned At","Status"];
    const R=issues.map(i=>[i.id,i.equipmentDisplay,i.equipmentCategory,i.studentName,i.enrollmentNo,i.groupNo,i.phone,i.email||"",i.semester,i.section||"",i.supervisor||"",i.purpose||"",fmt(i.issuedAt),fmt(i.dueAt),i.returnedAt?fmt(i.returnedAt):"",i.status]);
    const csv=[H,...R].map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob=new Blob([csv],{type:"text/csv"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;a.download=`organic_unit_records_${Date.now()}.csv`;a.click();
  }

  // ── Loading Screen
  if(loading)return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:G.g50}}>
      <div style={{textAlign:"center"}}>
        <div style={{fontSize:58,marginBottom:14}}>🌿</div>
        <div style={{fontWeight:800,color:G.g700,fontSize:18}}>Loading Organic Unit System...</div>
        <div style={{color:"#86efac",marginTop:6,fontSize:14}}>College of Agriculture, Balaghat</div>
      </div>
    </div>
  );

  if(view==="login")return <AdminLogin onLogin={handleAdminLogin} onBack={()=>setView("home")}/>;

  if(view==="admin")return(
    <>
      {toast&&<Toast {...toast}/>}
      <AdminDashboard
        equipment={equipment} issues={issues} activeIssues={activeIssues} issuedSet={issuedSet}
        adminPwd={adminPwd} onReturn={handleReturn} onAdd={handleAddEq} onEdit={handleEditEq}
        onDelete={handleDeleteEq} onChangePwd={handleChangePwd}
        onLogout={()=>setView("home")} exportCSV={exportCSV}
      />
    </>
  );

  // ════════════════════════════════════════════════
  //  HOME / PUBLIC VIEW
  // ════════════════════════════════════════════════
  return(
    <div style={{minHeight:"100vh",background:"linear-gradient(180deg,#f0fdf4 0%,#fafff7 100%)",fontFamily:"'Segoe UI',system-ui,sans-serif"}}>
      {toast&&<Toast {...toast}/>}
      {issueModal&&<IssueModal item={issueModal} onClose={()=>setIssueModal(null)} onSubmit={handleIssue}/>}
      {returnModal&&<ReturnModal issue={returnModal} onClose={()=>setReturnModal(null)} onReturn={handleReturn}/>}

      {/* ── HEADER */}
      <header style={{background:`linear-gradient(135deg,${G.g900} 0%,#1e4d2e 60%,${G.g800} 100%)`,color:"white",boxShadow:"0 4px 28px rgba(0,0,0,.25)"}}>
        <div style={{maxWidth:1200,margin:"0 auto",padding:"16px 20px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}>
            <div style={{display:"flex",alignItems:"center",gap:16}}>
              <div style={{background:"rgba(255,255,255,.15)",borderRadius:16,padding:"10px 13px",fontSize:32,lineHeight:1}}>🌿</div>
              <div>
                <div style={{fontWeight:900,fontSize:21,lineHeight:1.2,letterSpacing:-.3}}>College of Agriculture, Balaghat</div>
                <div style={{color:"#86efac",fontSize:14,fontWeight:700,marginTop:4}}>Organic Unit — Equipment Management System</div>
                <div style={{color:"rgba(255,255,255,.5)",fontSize:11,marginTop:2}}>Jawaharlal Nehru Krishi Vishwavidyalaya (JNKVV), Jabalpur, Madhya Pradesh</div>
              </div>
            </div>
            <button onClick={()=>setView("login")} style={{
              background:"rgba(255,255,255,.15)",color:"white",
              border:"1.5px solid rgba(255,255,255,.35)",
              borderRadius:11,padding:"9px 20px",fontWeight:700,cursor:"pointer",fontSize:13,
              display:"flex",alignItems:"center",gap:7
            }}>🔐 Admin Login</button>
          </div>
        </div>
      </header>

      {/* ── STATS BAR */}
      <div style={{background:G.white,borderBottom:`1px solid #e5e7eb`,boxShadow:"0 2px 8px rgba(0,0,0,.05)"}}>
        <div style={{maxWidth:1200,margin:"0 auto",padding:"11px 20px",display:"flex",flexWrap:"wrap",gap:12,justifyContent:"center",alignItems:"center"}}>
          {[
            {icon:"📦",label:"Total Items",value:equipment.length,bg:"#f1f5f9",c:"#334155"},
            {icon:"✅",label:"Available",value:equipment.length-issuedSet.size,bg:G.g100,c:G.g700},
            {icon:"🔴",label:"Currently Issued",value:issuedSet.size,bg:G.r100,c:G.r600},
            {icon:"📅",label:"Issue Duration",value:`${ISSUE_DAYS} Days`,bg:G.b100,c:G.b700},
            {icon:"⏰",label:"Auto-Return",value:"After 5 Days",bg:G.a100,c:G.a600},
          ].map(s=>(
            <div key={s.label} style={{background:s.bg,borderRadius:999,padding:"7px 18px",display:"flex",alignItems:"center",gap:8}}>
              <span style={{fontSize:16}}>{s.icon}</span>
              <span style={{fontWeight:900,fontSize:16,color:s.c}}>{s.value}</span>
              <span style={{fontSize:11,color:s.c,opacity:.8,fontWeight:700}}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── FILTERS */}
      <div style={{maxWidth:1200,margin:"0 auto",padding:"18px 20px 0"}}>
        <div style={{display:"flex",flexWrap:"wrap",gap:12,alignItems:"center"}}>
          <div style={{position:"relative",flex:1,minWidth:220}}>
            <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",fontSize:15,pointerEvents:"none"}}>🔍</span>
            <input style={{...INP,paddingLeft:38,paddingRight:14,fontSize:14}} placeholder="Search by name, model, number, category..." value={searchQ} onChange={e=>setSearchQ(e.target.value)}/>
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {ALL_CATS.map(cat=>(
              <button key={cat} onClick={()=>setFilterCat(cat)} style={{
                background:filterCat===cat?G.g700:G.white,
                color:filterCat===cat?"white":G.gray700,
                border:`1.5px solid ${filterCat===cat?G.g700:G.gray300}`,
                borderRadius:999,padding:"7px 16px",fontWeight:700,cursor:"pointer",
                fontSize:12,transition:"all .2s",whiteSpace:"nowrap"
              }}>
                {cat!=="All"&&(CAT_ICON[cat]+" ")}{cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── EQUIPMENT GRID */}
      <div style={{maxWidth:1200,margin:"0 auto",padding:"18px 20px 48px"}}>
        {(filterCat==="All"?ALL_CATS.filter(c=>c!=="All"):[filterCat]).map(cat=>{
          const items=filteredEq.filter(e=>e.category===cat);
          if(!items.length)return null;
          return(
            <div key={cat} style={{marginBottom:34}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                <span style={{fontSize:24}}>{CAT_ICON[cat]||"📦"}</span>
                <h2 style={{fontWeight:900,fontSize:18,color:G.g900,margin:0}}>{cat}</h2>
                <span style={{fontSize:13,color:"#9ca3af",fontWeight:600}}>({items.length} items)</span>
                <div style={{flex:1,height:2,background:"linear-gradient(90deg,#86efac,transparent)",borderRadius:999,marginLeft:4}}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:16}}>
                {items.map(item=>(
                  <EqCard
                    key={item.id}
                    item={item}
                    issue={activeIssues.find(i=>i.equipmentId===item.id)}
                    onIssue={()=>{if(!issuedSet.has(item.id))setIssueModal(item);}}
                    onReturnReq={iss=>setReturnModal(iss)}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {filteredEq.length===0&&(
          <div style={{textAlign:"center",padding:"64px 20px",color:"#9ca3af"}}>
            <div style={{fontSize:48,marginBottom:12}}>🔍</div>
            <div style={{fontWeight:800,fontSize:18,color:G.gray700}}>No equipment found</div>
            <div style={{marginTop:6}}>Try adjusting your search or filter.</div>
          </div>
        )}
      </div>

      {/* ── FOOTER */}
      <footer style={{background:G.g900,color:"#86efac",textAlign:"center",padding:"18px 20px",fontSize:12}}>
        <div style={{fontWeight:700}}>© 2024 Organic Unit — College of Agriculture, Balaghat | JNKVV, Jabalpur, Madhya Pradesh</div>
        <div style={{marginTop:4,color:"rgba(134,239,172,.6)"}}>Equipment Management System • Auto-return after {ISSUE_DAYS} days • One group per item at a time</div>
      </footer>
    </div>
  );
}
