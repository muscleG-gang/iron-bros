import { useState, useRef, useEffect } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────

const USERS = {
  ganjia: { id: "ganjia", name: "Ganjia", emoji: "🦁", password: "iron1" },
  bro:    { id: "bro",    name: "铁哥们", emoji: "🐻", password: "iron2" },
};

const C = {
  bg:"#111111", surface:"#1a1a1a", card:"#222222", border:"#2e2e2e",
  orange:"#e85d26", orangeDim:"rgba(232,93,38,0.15)",
  gold:"#c8a96e", goldDim:"rgba(200,169,110,0.15)",
  green:"#27ae60", greenDim:"rgba(39,174,96,0.15)",
  text:"#f0ede8", muted:"#888888", dim:"#444444",
};

const MUSCLE_GROUPS = [
  { id:"chest",   label:"胸",   emoji:"🫁" },
  { id:"back",    label:"背",   emoji:"🔙" },
  { id:"legs",    label:"腿",   emoji:"🦵" },
  { id:"glutes",  label:"臀",   emoji:"🍑" },
  { id:"shoulder",label:"肩",   emoji:"🔝" },
  { id:"bicep",   label:"二头", emoji:"💪" },
  { id:"tricep",  label:"三头", emoji:"↗️" },
  { id:"core",    label:"核心", emoji:"⚡" },
  { id:"cardio",  label:"有氧", emoji:"🏃" },
];

const PRESET_EXERCISES = {
  chest:    ["卧推（杠铃）","上斜卧推","哑铃飞鸟","蝴蝶机夹胸","双杠臂屈伸","史密斯卧推"],
  back:     ["引体向上","高位下拉","坐姿划船","T杠划船","单臂哑铃划船","硬拉"],
  legs:     ["深蹲（杠铃）","腿举","腿屈伸","腿弯举","罗马尼亚硬拉","哈克深蹲"],
  glutes:   ["臀推（杠铃）","保加利亚分腿蹲","臀桥","贝壳式","跪姿后抬腿","侧卧蚌式"],
  shoulder: ["坐姿推举","侧平举","前平举","俯身飞鸟","面拉","阿诺德推举"],
  bicep:    ["杠铃弯举","哑铃弯举","锤式弯举","集中弯举","牧师凳弯举","绳索弯举"],
  tricep:   ["绳索下压","过顶伸展","窄距卧推","法式推举","仰卧臂屈伸","kickback"],
  core:     ["卷腹","平板支撑","俄罗斯转体","悬挂举腿","登山跑","死虫"],
  cardio:   ["跑步机","椭圆机","划船机","动感单车","跳绳","爬坡快走"],
};

const FEELINGS = ["🔥 超水准", "💪 状态很好", "😐 一般", "😴 疲惫但完成", "🤕 受伤/不适"];

const AI_SYSTEM = `你是"铁哥们"，专为中年健身人群（35-55岁）设计的全方位健身顾问AI。
核心专长：训练恢复分析、推拉蹲计划优化、Zone 2有氧、饮食营养、睡眠、关节保护、中年激素管理。
风格：像有经验的健身老炮，直接务实，给具体可操作建议，不废话。用数据支撑，口语化表达。
每次回答：直接回应→原因分析（中年生理角度）→可操作方案→必要时追问1-2个关键信息。`;

const FOOD_SYSTEM = `你是专业营养师，帮用户估算食物热量。用户会用自然语言描述吃了什么，你需要：
1. 识别食物和分量
2. 估算总热量（kcal）
3. 给出蛋白质/碳水/脂肪大致克数
以JSON格式返回，格式如下，不要加任何其他文字和markdown符号：
{"name":"食物名称","calories":数字,"protein":数字,"carbs":数字,"fat":数字,"note":"简短备注"}`;

// ─── Storage ──────────────────────────────────────────────────────────────────

const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const uk = (uid, s) => `ironbros_${uid}_${s}`;

// ─── Seed ─────────────────────────────────────────────────────────────────────

const seedWorkouts = (uid) => {
  if (store.get(uk(uid,"workouts"))) return;
  const today = new Date();
  const offsets = uid==="ganjia" ? [1,3,5,8,10,12,15,17,19,22] : [2,4,6,9,11,14,16,18,21,23];
  const muscleOptions = uid==="ganjia"
    ? ["chest","back","legs","cardio","chest","back","legs","cardio","chest","back"]
    : ["legs","cardio","chest","back","legs","glutes","chest","back","legs","chest"];
  const workouts = offsets.map((d,i) => {
    const date = new Date(today); date.setDate(today.getDate()-d);
    const mg = muscleOptions[i];
    const presets = PRESET_EXERCISES[mg] || [];
    const exs = presets.slice(0,2).map(name => ({
      id: Date.now()+Math.random(),
      name, sets:[
        {reps:10,weight:mg==="cardio"?0:60,feeling:"💪 状态很好"},
        {reps:10,weight:mg==="cardio"?0:60,feeling:"💪 状态很好"},
        {reps:8, weight:mg==="cardio"?0:65,feeling:"😐 一般"},
      ]
    }));
    return { id:`w${d}`, date:date.toISOString().split("T")[0], muscleGroup:mg, duration:50+Math.floor(Math.random()*25), exercises:exs, notes:"" };
  });
  store.set(uk(uid,"workouts"), workouts);
};

const seedProfile = (uid) => {
  if (store.get(uk(uid,"profile"))) return;
  const d = { ganjia:{age:42,weight:78,height:175,goal:"增肌减脂",trainYears:3,sleepHours:6.5}, bro:{age:45,weight:82,height:178,goal:"力量提升",trainYears:5,sleepHours:7} };
  store.set(uk(uid,"profile"), d[uid]||d.ganjia);
};

// ─── Shared UI ────────────────────────────────────────────────────────────────

const TabBar = ({ tabs, active, onClick }) => (
  <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:C.bg, borderTop:`1px solid ${C.border}`, display:"flex", zIndex:20 }}>
    {tabs.map(t => (
      <button key={t.id} onClick={()=>onClick(t.id)} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3, padding:"10px 4px 6px", background:"none", border:"none", cursor:"pointer", color:active===t.id?C.orange:C.dim, transition:"color 0.15s" }}>
        <span style={{fontSize:20}}>{t.icon}</span>
        <span style={{fontSize:10, fontWeight:active===t.id?700:400}}>{t.label}</span>
      </button>
    ))}
  </div>
);

const Card = ({children, style={}}) => (
  <div style={{background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:16, ...style}}>{children}</div>
);

const Btn = ({children, onClick, color="orange", disabled=false, style={}}) => (
  <button onClick={onClick} disabled={disabled} style={{
    padding:"11px 16px", borderRadius:10, border:"none", cursor:disabled?"not-allowed":"pointer",
    background: disabled ? C.card : color==="orange" ? `linear-gradient(135deg,${C.orange},#c0392b)` : color==="green" ? C.green : C.card,
    color: disabled ? C.dim : "#fff", fontWeight:700, fontSize:13, fontFamily:"inherit", transition:"all 0.15s", ...style
  }}>{children}</button>
);

const HeatMap = ({workouts}) => {
  const today = new Date();
  const days = Array.from({length:70},(_,i)=>{const d=new Date(today);d.setDate(today.getDate()-(69-i));return d.toISOString().split("T")[0];});
  const dateSet = new Set(workouts.map(w=>w.date));
  const weeks = [];
  for(let i=0;i<days.length;i+=7) weeks.push(days.slice(i,i+7));
  return (
    <div style={{display:"flex",gap:3}}>
      {weeks.map((wk,wi)=>(
        <div key={wi} style={{display:"flex",flexDirection:"column",gap:3}}>
          {wk.map((day,di)=>(
            <div key={di} title={day} style={{width:10,height:10,borderRadius:2,background:dateSet.has(day)?C.orange:C.border,opacity:dateSet.has(day)?1:0.5}}/>
          ))}
        </div>
      ))}
    </div>
  );
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────

const LoginScreen = ({onLogin}) => {
  const [sel,setSel]=useState(null); const [pw,setPw]=useState(""); const [err,setErr]=useState("");
  const attempt = () => { if(pw===USERS[sel].password) onLogin(sel); else setErr("密码不对，再试试"); };
  return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,fontFamily:"'Inter','PingFang SC','Microsoft YaHei',sans-serif"}}>
      <div style={{marginBottom:32,textAlign:"center"}}>
        <div style={{fontSize:52,marginBottom:12}}>🏋️</div>
        <div style={{fontSize:28,fontWeight:900,color:C.text,letterSpacing:"-1px"}}>铁哥们 Pro</div>
        <div style={{color:C.muted,fontSize:13,marginTop:6}}>中年健身追踪 · AI顾问 · 兄弟互卷</div>
      </div>
      <div style={{width:"100%",maxWidth:340}}>
        <div style={{color:C.muted,fontSize:12,marginBottom:10}}>选择你的账号</div>
        <div style={{display:"flex",gap:12,marginBottom:20}}>
          {Object.values(USERS).map(u=>(
            <button key={u.id} onClick={()=>{setSel(u.id);setErr("");setPw("");}} style={{flex:1,padding:"16px 12px",borderRadius:12,cursor:"pointer",background:sel===u.id?C.orangeDim:C.card,border:`2px solid ${sel===u.id?C.orange:C.border}`,color:C.text,transition:"all 0.15s"}}>
              <div style={{fontSize:28,marginBottom:6}}>{u.emoji}</div>
              <div style={{fontWeight:700,fontSize:14}}>{u.name}</div>
            </button>
          ))}
        </div>
        {sel && (<>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"12px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:10}}>
            <span style={{color:C.muted}}>🔒</span>
            <input type="password" placeholder="输入密码" value={pw} onChange={e=>{setPw(e.target.value);setErr("");}} onKeyDown={e=>e.key==="Enter"&&attempt()} style={{flex:1,background:"none",border:"none",color:C.text,fontSize:14,outline:"none",fontFamily:"inherit"}}/>
          </div>
          {err && <div style={{color:"#e74c3c",fontSize:12,marginBottom:10}}>{err}</div>}
          <button onClick={attempt} style={{width:"100%",padding:14,borderRadius:12,border:"none",background:`linear-gradient(135deg,${C.orange},#c0392b)`,color:"#fff",fontWeight:700,fontSize:15,cursor:"pointer"}}>进入 →</button>
          <div style={{color:C.dim,fontSize:11,textAlign:"center",marginTop:10}}>{sel==="ganjia"?"密码: iron1":"密码: iron2"}</div>
        </>)}
      </div>
    </div>
  );
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

const Dashboard = ({uid, workouts, profile}) => {
  const thisWeek = workouts.filter(w=>(new Date()-new Date(w.date))/86400000<=7);
  const streak = (()=>{
    let s=0; const today=new Date(); const ds=new Set(workouts.map(w=>w.date));
    for(let i=0;i<60;i++){const d=new Date(today);d.setDate(today.getDate()-i);if(ds.has(d.toISOString().split("T")[0]))s++;else if(i>0)break;}
    return s;
  })();
  const mgLabel = id => MUSCLE_GROUPS.find(m=>m.id===id)?.label || id;
  const mgEmoji = id => MUSCLE_GROUPS.find(m=>m.id===id)?.emoji || "💪";
  return (
    <div style={{padding:"20px 16px",display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{color:C.muted,fontSize:12}}>欢迎回来</div>
          <div style={{color:C.text,fontSize:22,fontWeight:800}}>{USERS[uid].emoji} {USERS[uid].name}</div>
        </div>
        <div style={{textAlign:"right"}}>
          <div style={{color:C.gold,fontSize:11,fontWeight:600}}>今日</div>
          <div style={{color:C.muted,fontSize:12}}>{new Date().toLocaleDateString("zh-CN",{month:"long",day:"numeric",weekday:"short"})}</div>
        </div>
      </div>
      <Card>
        <div style={{display:"flex",justifyContent:"space-around"}}>
          {[{v:thisWeek.length,l:"本周训练",c:C.orange},{v:streak,l:"连续打卡",c:C.gold},{v:workouts.length,l:"总训练次",c:C.text}].map(s=>(
            <div key={s.l} style={{textAlign:"center"}}>
              <div style={{fontSize:28,fontWeight:800,color:s.c,letterSpacing:"-1px"}}>{s.v}</div>
              <div style={{fontSize:11,color:C.muted,marginTop:2}}>{s.l}</div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:10,fontWeight:600}}>过去10周训练热力图</div>
        <HeatMap workouts={workouts}/>
      </Card>
      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:12,fontWeight:600}}>本周训练详情</div>
        {thisWeek.length===0
          ? <div style={{color:C.dim,fontSize:13}}>本周还没有记录，去记一次吧 💪</div>
          : thisWeek.slice(0,5).map(w=>(
            <div key={w.id} style={{marginBottom:12,paddingBottom:12,borderBottom:`1px solid ${C.border}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{fontSize:18}}>{mgEmoji(w.muscleGroup)}</span>
                  <div>
                    <div style={{color:C.text,fontSize:13,fontWeight:700}}>{mgLabel(w.muscleGroup)} · {w.duration}分钟</div>
                    <div style={{color:C.muted,fontSize:11}}>{w.date}</div>
                  </div>
                </div>
                <div style={{color:C.muted,fontSize:12}}>{w.exercises?.length||0}个动作</div>
              </div>
              {w.exercises?.slice(0,2).map(ex=>(
                <div key={ex.id} style={{background:C.surface,borderRadius:8,padding:"6px 10px",marginBottom:4,fontSize:12,color:C.muted,display:"flex",justifyContent:"space-between"}}>
                  <span>{ex.name}</span>
                  <span>{ex.sets?.length||0}组</span>
                </div>
              ))}
            </div>
          ))
        }
      </Card>
    </div>
  );
};

// ─── LOG WORKOUT ──────────────────────────────────────────────────────────────

const LogWorkout = ({uid, onSave}) => {
  const [step, setStep] = useState("muscle"); // muscle | exercises | done
  const [selectedMuscle, setSelectedMuscle] = useState(null);
  const [duration, setDuration] = useState("60");
  const [exercises, setExercises] = useState([]);
  const [customEx, setCustomEx] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);

  const addExercise = (name) => {
    if(exercises.find(e=>e.name===name)) return;
    setExercises(prev=>[...prev,{id:Date.now(),name,sets:[{reps:10,weight:0,feeling:"💪 状态很好"}]}]);
  };
  const addCustom = () => {
    if(!customEx.trim()) return;
    addExercise(customEx.trim());
    setCustomEx("");
  };
  const removeExercise = (id) => setExercises(prev=>prev.filter(e=>e.id!==id));
  const updateSet = (exId, si, field, val) => {
    setExercises(prev=>prev.map(e=>e.id===exId?{...e,sets:e.sets.map((s,i)=>i===si?{...s,[field]:val}:s)}:e));
  };
  const addSet = (exId) => {
    setExercises(prev=>prev.map(e=>{
      if(e.id!==exId) return e;
      const last=e.sets[e.sets.length-1];
      return {...e,sets:[...e.sets,{...last}]};
    }));
  };
  const removeSet = (exId, si) => {
    setExercises(prev=>prev.map(e=>e.id===exId?{...e,sets:e.sets.filter((_,i)=>i!==si)}:e));
  };

  const save = () => {
    const key = uk(uid,"workouts");
    const existing = store.get(key)||[];
    const entry = { id:Date.now().toString(), date:new Date().toISOString().split("T")[0], muscleGroup:selectedMuscle, duration:parseInt(duration)||60, exercises, notes };
    store.set(key,[entry,...existing]);
    setSaved(true);
    setTimeout(()=>{setSaved(false);onSave();setStep("muscle");setSelectedMuscle(null);setExercises([]);setNotes("");},1500);
  };

  const mgInfo = MUSCLE_GROUPS.find(m=>m.id===selectedMuscle);
  const presets = selectedMuscle ? PRESET_EXERCISES[selectedMuscle]||[] : [];

  if(step==="muscle") return (
    <div style={{padding:"20px 16px",display:"flex",flexDirection:"column",gap:16}}>
      <div style={{color:C.text,fontSize:20,fontWeight:800}}>记录训练 📝</div>
      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:12,fontWeight:600}}>今天练的部位</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
          {MUSCLE_GROUPS.map(mg=>(
            <button key={mg.id} onClick={()=>setSelectedMuscle(mg.id===selectedMuscle?null:mg.id)} style={{
              padding:"12px 8px",borderRadius:10,border:`1px solid ${selectedMuscle===mg.id?C.orange:C.border}`,
              background:selectedMuscle===mg.id?C.orangeDim:"transparent",cursor:"pointer",fontFamily:"inherit",
              display:"flex",flexDirection:"column",alignItems:"center",gap:4,
            }}>
              <span style={{fontSize:20}}>{mg.emoji}</span>
              <span style={{color:selectedMuscle===mg.id?C.orange:C.muted,fontSize:12,fontWeight:selectedMuscle===mg.id?700:400}}>{mg.label}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:10,fontWeight:600}}>训练时长（分钟）</div>
        <div style={{display:"flex",gap:8}}>
          {["30","45","60","75","90"].map(d=>(
            <button key={d} onClick={()=>setDuration(d)} style={{flex:1,padding:"10px 4px",borderRadius:8,border:`1px solid ${duration===d?C.orange:C.border}`,background:duration===d?C.orangeDim:"transparent",color:duration===d?C.orange:C.muted,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>{d}</button>
          ))}
        </div>
      </Card>
      <Btn onClick={()=>setStep("exercises")} disabled={!selectedMuscle} style={{width:"100%"}}>
        下一步：填写动作 →
      </Btn>
    </div>
  );

  return (
    <div style={{padding:"20px 16px",display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <button onClick={()=>setStep("muscle")} style={{background:"none",border:"none",color:C.muted,cursor:"pointer",fontSize:18}}>←</button>
        <div style={{color:C.text,fontSize:18,fontWeight:800}}>{mgInfo?.emoji} {mgInfo?.label} · {duration}分钟</div>
      </div>

      {/* Quick add presets */}
      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:10,fontWeight:600}}>常用动作快速添加</div>
        <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
          {presets.map(name=>(
            <button key={name} onClick={()=>addExercise(name)} style={{
              padding:"6px 10px",borderRadius:20,fontSize:12,cursor:"pointer",fontFamily:"inherit",
              background:exercises.find(e=>e.name===name)?C.orangeDim:C.surface,
              border:`1px solid ${exercises.find(e=>e.name===name)?C.orange:C.border}`,
              color:exercises.find(e=>e.name===name)?C.orange:C.muted,
            }}>{exercises.find(e=>e.name===name)?"✓ ":""}{name}</button>
          ))}
        </div>
        <div style={{display:"flex",gap:8,marginTop:10}}>
          <input value={customEx} onChange={e=>setCustomEx(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addCustom()} placeholder="自定义动作名称…" style={{flex:1,background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px",color:C.text,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
          <button onClick={addCustom} style={{padding:"8px 14px",borderRadius:8,background:C.orange,border:"none",color:"#fff",fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>+添加</button>
        </div>
      </Card>

      {/* Exercise set detail */}
      {exercises.map(ex=>(
        <Card key={ex.id}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{color:C.text,fontSize:14,fontWeight:700}}>{ex.name}</div>
            <button onClick={()=>removeExercise(ex.id)} style={{background:"none",border:"none",color:C.dim,cursor:"pointer",fontSize:16}}>✕</button>
          </div>
          {/* Header */}
          <div style={{display:"grid",gridTemplateColumns:"32px 1fr 1fr 1fr 24px",gap:6,marginBottom:6}}>
            {["组","次数","重量(kg)","状态",""].map(h=><div key={h} style={{color:C.dim,fontSize:10,textAlign:"center"}}>{h}</div>)}
          </div>
          {ex.sets.map((s,si)=>(
            <div key={si} style={{display:"grid",gridTemplateColumns:"32px 1fr 1fr 1fr 24px",gap:6,marginBottom:8,alignItems:"center"}}>
              <div style={{color:C.muted,fontSize:12,textAlign:"center",fontWeight:600}}>#{si+1}</div>
              <input type="number" value={s.reps} onChange={e=>updateSet(ex.id,si,"reps",e.target.value)}
                style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"6px 0",color:C.text,fontSize:13,textAlign:"center",outline:"none",fontFamily:"inherit",width:"100%"}}/>
              <input type="number" value={s.weight} onChange={e=>updateSet(ex.id,si,"weight",e.target.value)}
                style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"6px 0",color:C.text,fontSize:13,textAlign:"center",outline:"none",fontFamily:"inherit",width:"100%"}}/>
              <select value={s.feeling} onChange={e=>updateSet(ex.id,si,"feeling",e.target.value)}
                style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"4px 2px",color:C.text,fontSize:11,outline:"none",fontFamily:"inherit",width:"100%"}}>
                {FEELINGS.map(f=><option key={f} value={f}>{f}</option>)}
              </select>
              <button onClick={()=>removeSet(ex.id,si)} style={{background:"none",border:"none",color:C.dim,cursor:"pointer",fontSize:14,padding:0}}>✕</button>
            </div>
          ))}
          <button onClick={()=>addSet(ex.id)} style={{width:"100%",padding:"7px",borderRadius:8,border:`1px dashed ${C.border}`,background:"transparent",color:C.muted,fontSize:12,cursor:"pointer",fontFamily:"inherit",marginTop:2}}>+ 加一组</button>
        </Card>
      ))}

      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:8,fontWeight:600}}>备注（可选）</div>
        <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="今天有什么感受？哪里特别酸？" rows={2}
          style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 12px",color:C.text,fontSize:13,fontFamily:"inherit",resize:"none",outline:"none",boxSizing:"border-box"}}/>
      </Card>

      <Btn onClick={save} disabled={exercises.length===0||saved} style={{width:"100%"}}>
        {saved ? "✅ 已保存！" : "保存训练记录"}
      </Btn>
    </div>
  );
};

// ─── FOOD / CALORIE TRACKER ───────────────────────────────────────────────────

const FoodTracker = ({uid}) => {
  const today = new Date().toISOString().split("T")[0];
  const key = uk(uid,`food_${today}`);
  const [entries, setEntries] = useState(store.get(key)||[]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const totalCals = entries.reduce((s,e)=>s+e.calories,0);
  const totalProt = entries.reduce((s,e)=>s+e.protein,0);
  const totalCarbs = entries.reduce((s,e)=>s+e.carbs,0);
  const totalFat = entries.reduce((s,e)=>s+e.fat,0);

  const addFood = async () => {
    if(!input.trim()||loading) return;
    const text = input.trim();
    setInput(""); setLoading(true); setErr("");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:300,system:FOOD_SYSTEM,messages:[{role:"user",content:text}]})
      });
      const data = await res.json();
      const raw = data.content?.find(b=>b.type==="text")?.text||"";
      const clean = raw.replace(/```json|```/g,"").trim();
      const parsed = JSON.parse(clean);
      const entry = {...parsed, id:Date.now(), input:text, time:new Date().toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"})};
      const newEntries = [...entries, entry];
      setEntries(newEntries);
      store.set(key, newEntries);
    } catch(e) {
      setErr("解析失败，再描述得具体一点试试");
    }
    setLoading(false);
  };

  const removeEntry = (id) => {
    const updated = entries.filter(e=>e.id!==id);
    setEntries(updated); store.set(key,updated);
  };

  const macroBar = (val, total, color) => (
    <div style={{flex:1}}>
      <div style={{background:C.border,borderRadius:4,height:4,overflow:"hidden"}}>
        <div style={{width:`${Math.min(100,(val/Math.max(total,1))*100)}%`,background:color,height:"100%",borderRadius:4,transition:"width 0.3s"}}/>
      </div>
    </div>
  );

  const GOAL_CALS = 2200;

  return (
    <div style={{padding:"20px 16px",display:"flex",flexDirection:"column",gap:16}}>
      <div style={{color:C.text,fontSize:20,fontWeight:800}}>饮食热量 🍗</div>

      {/* Today summary */}
      <Card>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:12}}>
          <div>
            <div style={{color:C.muted,fontSize:11,fontWeight:600}}>今日摄入</div>
            <div style={{color:totalCals>GOAL_CALS?C.orange:C.green,fontSize:36,fontWeight:900,letterSpacing:"-2px",lineHeight:1}}>{totalCals}</div>
            <div style={{color:C.muted,fontSize:11}}>kcal / 目标 {GOAL_CALS}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{color:C.muted,fontSize:10}}>剩余</div>
            <div style={{color:C.text,fontSize:22,fontWeight:700}}>{Math.max(0,GOAL_CALS-totalCals)}</div>
            <div style={{color:C.muted,fontSize:10}}>kcal</div>
          </div>
        </div>
        {/* Progress bar */}
        <div style={{background:C.border,borderRadius:6,height:8,overflow:"hidden",marginBottom:12}}>
          <div style={{width:`${Math.min(100,(totalCals/GOAL_CALS)*100)}%`,background:`linear-gradient(90deg,${C.green},${C.orange})`,height:"100%",borderRadius:6,transition:"width 0.4s"}}/>
        </div>
        {/* Macros */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
          {[{l:"蛋白质",v:totalProt,u:"g",c:"#3498db"},{l:"碳水",v:totalCarbs,u:"g",c:C.orange},{l:"脂肪",v:totalFat,u:"g",c:C.gold}].map(m=>(
            <div key={m.l} style={{textAlign:"center"}}>
              <div style={{color:m.c,fontSize:18,fontWeight:700}}>{Math.round(m.v)}<span style={{fontSize:10,fontWeight:400}}>{m.u}</span></div>
              <div style={{color:C.muted,fontSize:10}}>{m.l}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Input */}
      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:8,fontWeight:600}}>添加饮食记录</div>
        <div style={{color:C.dim,fontSize:12,marginBottom:10,lineHeight:1.6}}>
          直接说你吃了什么，AI帮你估算热量 👇
        </div>
        <div style={{display:"flex",gap:8,marginBottom:err?8:0}}>
          <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addFood()}
            placeholder="例：中午吃了一碗炒饭，一杯大杯拿铁…" disabled={loading}
            style={{flex:1,background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 12px",color:C.text,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
          <button onClick={addFood} disabled={!input.trim()||loading} style={{padding:"10px 14px",borderRadius:8,border:"none",background:input.trim()&&!loading?`linear-gradient(135deg,${C.orange},#c0392b)`:C.border,color:"#fff",fontSize:13,cursor:input.trim()&&!loading?"pointer":"not-allowed",fontFamily:"inherit",whiteSpace:"nowrap"}}>
            {loading?"…":"记录"}
          </button>
        </div>
        {err && <div style={{color:"#e74c3c",fontSize:12}}>{err}</div>}
        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:10}}>
          {["一碗米饭","一个鸡蛋","一杯牛奶","一块鸡胸肉200g","一杯星巴克大杯拿铁","一个香蕉"].map(s=>(
            <button key={s} onClick={()=>setInput(s)} style={{padding:"5px 10px",borderRadius:16,border:`1px solid ${C.border}`,background:C.surface,color:C.muted,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>{s}</button>
          ))}
        </div>
      </Card>

      {/* Food log */}
      {entries.length>0 && (
        <div>
          <div style={{color:C.muted,fontSize:11,marginBottom:10,fontWeight:600}}>今日记录</div>
          {entries.map(e=>(
            <div key={e.id} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"12px 14px",marginBottom:8,display:"flex",gap:10,alignItems:"flex-start"}}>
              <div style={{flex:1}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                  <div style={{color:C.text,fontSize:13,fontWeight:600}}>{e.name}</div>
                  <div style={{color:C.orange,fontSize:16,fontWeight:800}}>{e.calories}<span style={{fontSize:10,fontWeight:400,color:C.muted}}>kcal</span></div>
                </div>
                <div style={{color:C.muted,fontSize:11,marginBottom:4}}>"{e.input}"</div>
                <div style={{display:"flex",gap:10,fontSize:11}}>
                  <span style={{color:"#3498db"}}>蛋白{Math.round(e.protein)}g</span>
                  <span style={{color:C.orange}}>碳水{Math.round(e.carbs)}g</span>
                  <span style={{color:C.gold}}>脂肪{Math.round(e.fat)}g</span>
                  {e.note && <span style={{color:C.dim}}>· {e.note}</span>}
                </div>
              </div>
              <button onClick={()=>removeEntry(e.id)} style={{background:"none",border:"none",color:C.dim,cursor:"pointer",fontSize:16,padding:0,flexShrink:0}}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── AI CHAT ──────────────────────────────────────────────────────────────────

const AIChat = ({uid, profile, workouts}) => {
  const [messages,setMessages]=useState([]);
  const [input,setInput]=useState("");
  const [loading,setLoading]=useState(false);
  const bottomRef=useRef(null);
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:"smooth"});},[messages,loading]);

  const mgLabel = id => MUSCLE_GROUPS.find(m=>m.id===id)?.label||id;
  const recentSummary = workouts.slice(0,5).map(w=>{
    const exSummary = w.exercises?.map(e=>`${e.name}(${e.sets?.length||0}组)`).join("、")||"";
    return `${w.date} 练${mgLabel(w.muscleGroup)} ${w.duration}分钟${exSummary?`：${exSummary}`:""}`;
  }).join("；");
  const ctx = `用户：${USERS[uid].name}，${profile?.age||"未知"}岁，${profile?.weight||"未知"}kg，练了${profile?.trainYears||"未知"}年，目标：${profile?.goal||"未设"}。近期训练：${recentSummary}。`;

  const send = async(text) => {
    const msg=text||input.trim(); if(!msg||loading) return;
    setInput("");
    const newMsgs=[...messages,{role:"user",content:msg}];
    setMessages(newMsgs); setLoading(true);
    try {
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:AI_SYSTEM+"\n\n"+ctx,messages:newMsgs})});
      const data=await res.json();
      const reply=data.content?.find(b=>b.type==="text")?.text||"网络问题，重试一下";
      setMessages([...newMsgs,{role:"assistant",content:reply}]);
    } catch { setMessages([...newMsgs,{role:"assistant",content:"网络出问题了"}]); }
    setLoading(false);
  };

  const chips=["恢复太慢怎么办","帮我看看我的训练计划","腿还在酸正常吗","关节保护建议","饮食蛋白质够吗"];

  return (
    <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 120px)"}}>
      <div style={{padding:"16px 16px 8px",borderBottom:`1px solid ${C.border}`}}>
        <div style={{color:C.text,fontSize:18,fontWeight:800}}>🤖 AI顾问</div>
        <div style={{color:C.muted,fontSize:11,marginTop:2}}>已读取你的训练数据，直接说烦恼</div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:16}}>
        {messages.length===0&&(
          <div style={{marginBottom:16}}>
            <Card style={{marginBottom:12}}>
              <div style={{fontSize:16,marginBottom:6}}>💪 兄弟，有什么问题直说</div>
              <div style={{color:C.muted,fontSize:13,lineHeight:1.7}}>我已经看过你的训练记录了，直接说烦恼就行。</div>
            </Card>
            <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
              {chips.map(c=><button key={c} onClick={()=>send(c)} style={{padding:"7px 12px",borderRadius:20,background:C.card,border:`1px solid ${C.border}`,color:C.muted,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>{c}</button>)}
            </div>
          </div>
        )}
        {messages.map((m,i)=>(
          <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start",marginBottom:12}}>
            {m.role==="assistant"&&<div style={{width:28,height:28,borderRadius:"50%",background:`linear-gradient(135deg,${C.orange},#c0392b)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,marginRight:8,flexShrink:0,marginTop:2}}>🏋️</div>}
            <div style={{maxWidth:"78%",padding:"11px 14px",fontSize:13,lineHeight:1.75,whiteSpace:"pre-wrap",wordBreak:"break-word",background:m.role==="user"?`linear-gradient(135deg,${C.orange},#c0392b)`:C.card,color:C.text,borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",border:m.role==="user"?"none":`1px solid ${C.border}`}}>{m.content}</div>
          </div>
        ))}
        {loading&&(
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
            <div style={{width:28,height:28,borderRadius:"50%",background:`linear-gradient(135deg,${C.orange},#c0392b)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🏋️</div>
            <div style={{display:"flex",gap:4,padding:"12px 14px",background:C.card,border:`1px solid ${C.border}`,borderRadius:"16px 16px 16px 4px"}}>
              {[0,1,2].map(i=><div key={i} style={{width:7,height:7,borderRadius:"50%",background:C.orange,animation:"bounce 1.2s infinite",animationDelay:`${i*0.2}s`}}/>)}
            </div>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>
      <div style={{padding:"10px 16px 16px",borderTop:`1px solid ${C.border}`}}>
        <div style={{display:"flex",gap:8,background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"8px 8px 8px 14px",alignItems:"flex-end"}}>
          <textarea value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
            onInput={e=>{e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,100)+"px";}}
            placeholder="问问题…" rows={1}
            style={{flex:1,background:"none",border:"none",color:C.text,fontSize:13,fontFamily:"inherit",resize:"none",outline:"none",maxHeight:100,overflowY:"auto"}}/>
          <button onClick={()=>send()} disabled={!input.trim()||loading} style={{width:32,height:32,borderRadius:8,border:"none",background:input.trim()&&!loading?`linear-gradient(135deg,${C.orange},#c0392b)`:C.border,cursor:input.trim()&&!loading?"pointer":"not-allowed",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13" stroke="white" strokeWidth="2.5" strokeLinecap="round"/><path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── SOCIAL ───────────────────────────────────────────────────────────────────

const Social = ({uid}) => {
  const otherId = uid==="ganjia"?"bro":"ganjia";
  const myW = store.get(uk(uid,"workouts"))||[];
  const theirW = store.get(uk(otherId,"workouts"))||[];
  const mgLabel = id => MUSCLE_GROUPS.find(m=>m.id===id)?.label||id;
  const mgEmoji = id => MUSCLE_GROUPS.find(m=>m.id===id)?.emoji||"💪";

  const streak = (ws) => {
    let s=0; const today=new Date(); const ds=new Set(ws.map(w=>w.date));
    for(let i=0;i<60;i++){const d=new Date(today);d.setDate(today.getDate()-i);if(ds.has(d.toISOString().split("T")[0]))s++;else if(i>0)break;}
    return s;
  };
  const myStreak=streak(myW); const theirStreak=streak(theirW);

  const allFeed=[
    ...myW.slice(0,8).map(w=>({...w,who:uid,user:USERS[uid]})),
    ...theirW.slice(0,8).map(w=>({...w,who:otherId,user:USERS[otherId]})),
  ].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,12);

  return (
    <div style={{padding:"20px 16px",display:"flex",flexDirection:"column",gap:16}}>
      <div style={{color:C.text,fontSize:20,fontWeight:800}}>兄弟互卷 🔥</div>
      <Card>
        <div style={{color:C.muted,fontSize:11,marginBottom:12,fontWeight:600}}>连续打卡 PK</div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          {[{uid,streak:myStreak,c:C.orange},{uid:otherId,streak:theirStreak,c:C.gold}].map((p,i)=>(
            <div key={p.uid} style={{flex:1,textAlign:"center"}}>
              <div style={{fontSize:24,marginBottom:4}}>{USERS[p.uid].emoji}</div>
              <div style={{color:C.text,fontSize:13,fontWeight:700}}>{USERS[p.uid].name}</div>
              <div style={{color:p.c,fontSize:32,fontWeight:900,marginTop:4,letterSpacing:"-1px"}}>{p.streak}</div>
              <div style={{color:C.muted,fontSize:10}}>天</div>
            </div>
          ))}
        </div>
        <div style={{marginTop:12,background:C.surface,borderRadius:8,padding:"8px 12px",textAlign:"center",fontSize:12,color:C.muted}}>
          {myStreak>theirStreak?`🏆 你领先 ${myStreak-theirStreak} 天，继续保持！`:myStreak<theirStreak?`💪 哥们领先 ${theirStreak-myStreak} 天，快追！`:"🤝 打平，继续卷！"}
        </div>
      </Card>
      <Card>
        <div style={{display:"flex",justifyContent:"space-around"}}>
          {[{l:"你·总",v:myW.length,c:C.orange},{l:"你·本周",v:myW.filter(w=>(new Date()-new Date(w.date))/86400000<=7).length,c:C.orange},{l:"哥们·总",v:theirW.length,c:C.gold},{l:"哥们·本周",v:theirW.filter(w=>(new Date()-new Date(w.date))/86400000<=7).length,c:C.gold}].map(s=>(
            <div key={s.l} style={{textAlign:"center"}}>
              <div style={{color:s.c,fontSize:22,fontWeight:800}}>{s.v}</div>
              <div style={{color:C.muted,fontSize:10}}>{s.l}</div>
            </div>
          ))}
        </div>
      </Card>
      <div>
        <div style={{color:C.muted,fontSize:11,marginBottom:10,fontWeight:600}}>最新动态</div>
        {allFeed.map((w,i)=>(
          <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"12px 14px",marginBottom:8}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <span style={{fontSize:18}}>{w.user.emoji}</span>
                <span style={{color:w.who===uid?C.orange:C.gold,fontWeight:700,fontSize:13}}>{w.user.name}</span>
              </div>
              <span style={{color:C.dim,fontSize:11}}>{w.date}</span>
            </div>
            <div style={{color:C.text,fontSize:13,marginBottom:4}}>{mgEmoji(w.muscleGroup)} {mgLabel(w.muscleGroup)} · {w.duration}分钟</div>
            {w.exercises?.length>0&&(
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                {w.exercises.map(e=>(
                  <span key={e.id} style={{background:C.surface,borderRadius:20,padding:"3px 8px",fontSize:11,color:C.muted}}>
                    {e.name} {e.sets?.length||0}组
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── PROFILE ──────────────────────────────────────────────────────────────────

const Profile = ({uid, profile, setProfile, onLogout}) => {
  const [editing,setEditing]=useState(false);
  const [form,setForm]=useState(profile||{});
  const save=()=>{store.set(uk(uid,"profile"),form);setProfile(form);setEditing(false);};
  const fields=[{key:"age",label:"年龄",unit:"岁"},{key:"weight",label:"体重",unit:"kg"},{key:"height",label:"身高",unit:"cm"},{key:"trainYears",label:"训练年限",unit:"年"},{key:"sleepHours",label:"平均睡眠",unit:"小时"}];
  const goals=["增肌减脂","力量提升","耐力提升","保持健康","减重"];
  return (
    <div style={{padding:"20px 16px",display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div style={{color:C.text,fontSize:20,fontWeight:800}}>个人设置 ⚙️</div>
        <button onClick={()=>editing?save():setEditing(true)} style={{padding:"8px 16px",borderRadius:8,border:`1px solid ${editing?C.orange:C.border}`,background:editing?`linear-gradient(135deg,${C.orange},#c0392b)`:C.card,color:editing?"#fff":C.muted,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>{editing?"保存":"编辑"}</button>
      </div>
      <Card>
        <div style={{textAlign:"center",marginBottom:16}}>
          <div style={{fontSize:48,marginBottom:8}}>{USERS[uid].emoji}</div>
          <div style={{color:C.text,fontSize:18,fontWeight:700}}>{USERS[uid].name}</div>
        </div>
        {fields.map(f=>(
          <div key={f.key} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <span style={{color:C.muted,fontSize:13}}>{f.label}</span>
            {editing
              ? <input type="number" value={form[f.key]||""} onChange={e=>setForm({...form,[f.key]:e.target.value})} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"6px 10px",color:C.text,fontSize:13,width:80,textAlign:"right",outline:"none",fontFamily:"inherit"}}/>
              : <span style={{color:C.text,fontWeight:600,fontSize:13}}>{profile?.[f.key]||"--"} {f.unit}</span>
            }
          </div>
        ))}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{color:C.muted,fontSize:13}}>训练目标</span>
          {editing
            ? <select value={form.goal||""} onChange={e=>setForm({...form,goal:e.target.value})} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"6px 10px",color:C.text,fontSize:13,outline:"none",fontFamily:"inherit"}}>{goals.map(g=><option key={g} value={g}>{g}</option>)}</select>
            : <span style={{color:C.text,fontWeight:600,fontSize:13}}>{profile?.goal||"--"}</span>
          }
        </div>
      </Card>
      <button onClick={onLogout} style={{padding:14,borderRadius:12,border:`1px solid ${C.border}`,background:"transparent",color:C.muted,fontSize:14,cursor:"pointer",fontFamily:"inherit"}}>退出登录</button>
    </div>
  );
};

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export default function IronBros() {
  const [uid,setUid]=useState(null);
  const [tab,setTab]=useState("home");
  const [workouts,setWorkouts]=useState([]);
  const [profile,setProfileState]=useState(null);

  const loadData = (userId) => {
    seedWorkouts(userId); seedProfile(userId);
    setWorkouts(store.get(uk(userId,"workouts"))||[]);
    setProfileState(store.get(uk(userId,"profile")));
  };
  const login = (userId) => { setUid(userId); loadData(userId); setTab("home"); };
  const logout = () => { setUid(null); setTab("home"); };
  const refreshWorkouts = () => setWorkouts(store.get(uk(uid,"workouts"))||[]);

  const tabs=[
    {id:"home",icon:"📊",label:"总览"},
    {id:"log",icon:"✏️",label:"记录"},
    {id:"food",icon:"🍗",label:"饮食"},
    {id:"ai",icon:"🤖",label:"AI顾问"},
    {id:"social",icon:"🔥",label:"互卷"},
  ];

  if(!uid) return <LoginScreen onLogin={login}/>;

  return (
    <div style={{minHeight:"100vh",background:C.bg,maxWidth:480,margin:"0 auto",fontFamily:"'Inter','PingFang SC','Microsoft YaHei',sans-serif",display:"flex",flexDirection:"column"}}>
      <style>{`@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-7px)}} *{box-sizing:border-box} ::-webkit-scrollbar{width:3px} ::-webkit-scrollbar-thumb{background:${C.border};border-radius:2px} select option{background:${C.surface}}`}</style>
      <div style={{padding:"14px 16px 10px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:10,background:C.bg,position:"sticky",top:0,zIndex:10}}>
        <div style={{width:32,height:32,borderRadius:8,background:`linear-gradient(135deg,${C.orange},#c0392b)`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>🏋️</div>
        <div style={{color:C.text,fontSize:16,fontWeight:800,letterSpacing:"-0.5px"}}>铁哥们 Pro</div>
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:20}}>{USERS[uid].emoji}</span>
          <button onClick={logout} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:6,padding:"4px 8px",color:C.muted,fontSize:11,cursor:"pointer"}}>退出</button>
        </div>
      </div>
      <div style={{flex:1,overflowY:"auto",paddingBottom:80}}>
        {tab==="home"   && <Dashboard uid={uid} workouts={workouts} profile={profile}/>}
        {tab==="log"    && <LogWorkout uid={uid} onSave={refreshWorkouts}/>}
        {tab==="food"   && <FoodTracker uid={uid}/>}
        {tab==="ai"     && <AIChat uid={uid} profile={profile} workouts={workouts}/>}
        {tab==="social" && <Social uid={uid}/>}
      </div>
      <TabBar tabs={tabs} active={tab} onClick={setTab}/>
    </div>
  );
}
