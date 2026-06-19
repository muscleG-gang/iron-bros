import { useState, useRef, useEffect } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────

const USERS = {
  ganjia: { id: "ganjia", name: "Ganjia", emoji: "🦁", password: "iron1" },
  bro:    { id: "bro",    name: "铁哥们", emoji: "🐻", password: "iron2" },
};

const COLORS = {
  bg:       "#111111",
  surface:  "#1a1a1a",
  card:     "#222222",
  border:   "#2e2e2e",
  orange:   "#e85d26",
  orangeDim:"rgba(232,93,38,0.15)",
  gold:     "#c8a96e",
  goldDim:  "rgba(200,169,110,0.15)",
  text:     "#f0ede8",
  muted:    "#888888",
  dim:      "#444444",
};

const SYSTEM_PROMPT = `你是"铁哥们"，专为中年健身人群（35-55岁）设计的全方位健身顾问AI。
核心专长：训练恢复分析、推拉蹲计划优化、Zone 2有氧、饮食营养、睡眠、关节保护、中年激素管理。
风格：像有经验的健身老炮，直接务实，给具体可操作建议，不废话。用数据支撑，口语化表达。
每次回答：直接回应问题→原因分析（中年生理角度）→可操作方案→必要时追问1-2个关键信息。`;

const MUSCLE_GROUPS = ["胸", "背", "肩", "手臂", "腿", "臀", "核心", "有氧"];
const WORKOUT_TYPES = ["推（胸肩三头）", "拉（背二头）", "蹲（腿臀）", "Zone 2有氧", "全身", "上肢", "下肢", "核心"];

// ─── Storage helpers ──────────────────────────────────────────────────────────

const store = {
  get: (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set: (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} },
};

const getUserKey = (uid, suffix) => `ironbros_${uid}_${suffix}`;

// ─── Seed data ────────────────────────────────────────────────────────────────

const seedWorkouts = (uid) => {
  const key = getUserKey(uid, "workouts");
  if (store.get(key)) return;
  const today = new Date();
  const days = uid === "ganjia"
    ? [1, 3, 5, 8, 10, 12, 15, 17, 19, 22]
    : [2, 4, 6, 9, 11, 14, 16, 18, 21, 23];
  const types = uid === "ganjia"
    ? ["推（胸肩三头）","拉（背二头）","蹲（腿臀）","Zone 2有氧","推（胸肩三头）","拉（背二头）","蹲（腿臀）","Zone 2有氧","推（胸肩三头）","拉（背二头）"]
    : ["蹲（腿臀）","Zone 2有氧","推（胸肩三头）","拉（背二头）","蹲（腿臀）","Zone 2有氧","推（胸肩三头）","拉（背二头）","蹲（腿臀）","全身"];
  const workouts = days.map((d, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - d);
    return {
      id: `w${d}`,
      date: date.toISOString().split("T")[0],
      type: types[i],
      duration: 45 + Math.floor(Math.random() * 30),
      feeling: ["💪 状态很好", "😐 一般", "🔥 超水准", "😴 疲惫但完成"][Math.floor(Math.random()*4)],
      notes: "",
      muscles: [],
    };
  });
  store.set(key, workouts);
};

const seedProfile = (uid) => {
  const key = getUserKey(uid, "profile");
  if (store.get(key)) return;
  const defaults = {
    ganjia: { age: 42, weight: 78, height: 175, goal: "增肌减脂", trainYears: 3, restDays: 3, sleepHours: 6.5 },
    bro:    { age: 45, weight: 82, height: 178, goal: "力量提升", trainYears: 5, restDays: 3, sleepHours: 7 },
  };
  store.set(key, defaults[uid] || defaults.ganjia);
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const Tab = ({ icon, label, active, onClick }) => (
  <button onClick={onClick} style={{
    flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
    gap: 3, padding: "10px 4px 6px", background: "none", border: "none",
    cursor: "pointer", color: active ? COLORS.orange : COLORS.dim,
    transition: "color 0.15s",
  }}>
    <span style={{ fontSize: 20 }}>{icon}</span>
    <span style={{ fontSize: 10, fontWeight: active ? 700 : 400, letterSpacing: "0.3px" }}>{label}</span>
  </button>
);

const Card = ({ children, style = {} }) => (
  <div style={{
    background: COLORS.card, border: `1px solid ${COLORS.border}`,
    borderRadius: 14, padding: "16px", ...style,
  }}>{children}</div>
);

const StatBox = ({ value, label, color = COLORS.orange }) => (
  <div style={{ textAlign: "center" }}>
    <div style={{ fontSize: 28, fontWeight: 800, color, fontVariantNumeric: "tabular-nums", letterSpacing: "-1px" }}>{value}</div>
    <div style={{ fontSize: 11, color: COLORS.muted, marginTop: 2 }}>{label}</div>
  </div>
);

// ─── Heat Map ─────────────────────────────────────────────────────────────────

const HeatMap = ({ workouts }) => {
  const today = new Date();
  const days = Array.from({ length: 70 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (69 - i));
    return d.toISOString().split("T")[0];
  });
  const dateSet = new Set(workouts.map(w => w.date));
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {weeks.map((week, wi) => (
        <div key={wi} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {week.map((day, di) => (
            <div key={di} title={day} style={{
              width: 10, height: 10, borderRadius: 2,
              background: dateSet.has(day) ? COLORS.orange : COLORS.border,
              opacity: dateSet.has(day) ? 1 : 0.6,
            }} />
          ))}
        </div>
      ))}
    </div>
  );
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────

const LoginScreen = ({ onLogin }) => {
  const [selected, setSelected] = useState(null);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");

  const attempt = () => {
    if (!selected) return;
    if (pw === USERS[selected].password) { onLogin(selected); }
    else { setErr("密码不对，再试试"); }
  };

  return (
    <div style={{
      minHeight: "100vh", background: COLORS.bg, display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: 24, fontFamily: "'Inter','PingFang SC','Microsoft YaHei',sans-serif",
    }}>
      <div style={{ marginBottom: 32, textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🏋️</div>
        <div style={{ fontSize: 28, fontWeight: 900, color: COLORS.text, letterSpacing: "-1px" }}>铁哥们 Pro</div>
        <div style={{ color: COLORS.muted, fontSize: 13, marginTop: 6 }}>中年健身追踪 · AI顾问 · 兄弟互卷</div>
      </div>

      <div style={{ width: "100%", maxWidth: 340 }}>
        <div style={{ color: COLORS.muted, fontSize: 12, marginBottom: 10 }}>选择你的账号</div>
        <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
          {Object.values(USERS).map(u => (
            <button key={u.id} onClick={() => { setSelected(u.id); setErr(""); setPw(""); }} style={{
              flex: 1, padding: "16px 12px", borderRadius: 12, cursor: "pointer",
              background: selected === u.id ? COLORS.orangeDim : COLORS.card,
              border: `2px solid ${selected === u.id ? COLORS.orange : COLORS.border}`,
              color: COLORS.text, transition: "all 0.15s",
            }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>{u.emoji}</div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name}</div>
            </button>
          ))}
        </div>

        {selected && (
          <>
            <div style={{
              background: COLORS.card, border: `1px solid ${COLORS.border}`,
              borderRadius: 12, padding: "12px 16px", marginBottom: 12,
              display: "flex", alignItems: "center", gap: 10,
            }}>
              <span style={{ color: COLORS.muted, fontSize: 13 }}>🔒</span>
              <input
                type="password" placeholder="输入密码" value={pw}
                onChange={e => { setPw(e.target.value); setErr(""); }}
                onKeyDown={e => e.key === "Enter" && attempt()}
                style={{
                  flex: 1, background: "none", border: "none", color: COLORS.text,
                  fontSize: 14, outline: "none", fontFamily: "inherit",
                }}
              />
            </div>
            {err && <div style={{ color: "#e74c3c", fontSize: 12, marginBottom: 10 }}>{err}</div>}
            <button onClick={attempt} style={{
              width: "100%", padding: "14px", borderRadius: 12, border: "none",
              background: `linear-gradient(135deg, ${COLORS.orange}, #c0392b)`,
              color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer",
            }}>进入 →</button>
            <div style={{ color: COLORS.dim, fontSize: 11, textAlign: "center", marginTop: 10 }}>
              {selected === "ganjia" ? "密码: iron1" : "密码: iron2"}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

const Dashboard = ({ uid, workouts, profile }) => {
  const thisWeek = workouts.filter(w => {
    const d = new Date(w.date);
    const now = new Date();
    const diff = (now - d) / (1000 * 60 * 60 * 24);
    return diff <= 7;
  });

  const streak = (() => {
    let s = 0;
    const today = new Date();
    const dateSet = new Set(workouts.map(w => w.date));
    for (let i = 0; i < 60; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      if (dateSet.has(d.toISOString().split("T")[0])) s++;
      else if (i > 0) break;
    }
    return s;
  })();

  const user = USERS[uid];

  return (
    <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ color: COLORS.muted, fontSize: 12 }}>欢迎回来</div>
          <div style={{ color: COLORS.text, fontSize: 22, fontWeight: 800 }}>{user.emoji} {user.name}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: COLORS.gold, fontSize: 11, fontWeight: 600 }}>今日</div>
          <div style={{ color: COLORS.muted, fontSize: 12 }}>{new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" })}</div>
        </div>
      </div>

      <Card>
        <div style={{ display: "flex", justifyContent: "space-around" }}>
          <StatBox value={thisWeek.length} label="本周训练" />
          <div style={{ width: 1, background: COLORS.border }} />
          <StatBox value={streak} label="连续打卡" color={COLORS.gold} />
          <div style={{ width: 1, background: COLORS.border }} />
          <StatBox value={workouts.length} label="总训练次" />
        </div>
      </Card>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 10, fontWeight: 600 }}>过去10周训练热力图</div>
        <HeatMap workouts={workouts} />
        <div style={{ color: COLORS.dim, fontSize: 10, marginTop: 8 }}>🟧 = 有训练记录</div>
      </Card>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 12, fontWeight: 600 }}>本周训练</div>
        {thisWeek.length === 0
          ? <div style={{ color: COLORS.dim, fontSize: 13 }}>本周还没有记录，去记一次吧 💪</div>
          : thisWeek.slice(0, 4).map(w => (
            <div key={w.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div>
                <div style={{ color: COLORS.text, fontSize: 13, fontWeight: 600 }}>{w.type}</div>
                <div style={{ color: COLORS.muted, fontSize: 11 }}>{w.date} · {w.duration}分钟</div>
              </div>
              <div style={{ fontSize: 18 }}>{w.feeling?.split(" ")[0]}</div>
            </div>
          ))
        }
      </Card>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 10, fontWeight: 600 }}>个人数据</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[
            { label: "年龄", value: `${profile?.age || "--"} 岁` },
            { label: "体重", value: `${profile?.weight || "--"} kg` },
            { label: "训练年限", value: `${profile?.trainYears || "--"} 年` },
            { label: "目标", value: profile?.goal || "--" },
          ].map(item => (
            <div key={item.label} style={{ background: COLORS.surface, borderRadius: 8, padding: "10px 12px" }}>
              <div style={{ color: COLORS.muted, fontSize: 10 }}>{item.label}</div>
              <div style={{ color: COLORS.text, fontSize: 14, fontWeight: 600, marginTop: 2 }}>{item.value}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

// ─── LOG WORKOUT ──────────────────────────────────────────────────────────────

const LogWorkout = ({ uid, onSave }) => {
  const [type, setType] = useState("");
  const [duration, setDuration] = useState("60");
  const [feeling, setFeeling] = useState("");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);

  const save = () => {
    if (!type) return;
    const key = getUserKey(uid, "workouts");
    const existing = store.get(key) || [];
    const entry = {
      id: Date.now().toString(),
      date: new Date().toISOString().split("T")[0],
      type, duration: parseInt(duration) || 60,
      feeling, notes,
    };
    store.set(key, [entry, ...existing]);
    setSaved(true);
    setTimeout(() => { setSaved(false); onSave(); }, 1500);
  };

  const feelings = ["🔥 超水准", "💪 状态很好", "😐 一般", "😴 疲惫但完成", "🤕 受伤/不适"];

  return (
    <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ color: COLORS.text, fontSize: 20, fontWeight: 800 }}>记录训练 📝</div>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 10, fontWeight: 600 }}>训练类型</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {WORKOUT_TYPES.map(t => (
            <button key={t} onClick={() => setType(t)} style={{
              padding: "10px 8px", borderRadius: 10, border: `1px solid ${type === t ? COLORS.orange : COLORS.border}`,
              background: type === t ? COLORS.orangeDim : "transparent",
              color: type === t ? COLORS.orange : COLORS.muted,
              fontSize: 12, cursor: "pointer", transition: "all 0.15s",
              fontFamily: "inherit",
            }}>{t}</button>
          ))}
        </div>
      </Card>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 10, fontWeight: 600 }}>训练时长（分钟）</div>
        <div style={{ display: "flex", gap: 8 }}>
          {["30", "45", "60", "75", "90"].map(d => (
            <button key={d} onClick={() => setDuration(d)} style={{
              flex: 1, padding: "10px 4px", borderRadius: 8,
              border: `1px solid ${duration === d ? COLORS.orange : COLORS.border}`,
              background: duration === d ? COLORS.orangeDim : "transparent",
              color: duration === d ? COLORS.orange : COLORS.muted,
              fontSize: 13, cursor: "pointer", fontFamily: "inherit",
            }}>{d}</button>
          ))}
        </div>
      </Card>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 10, fontWeight: 600 }}>今天状态</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {feelings.map(f => (
            <button key={f} onClick={() => setFeeling(f)} style={{
              padding: "10px 14px", borderRadius: 10, textAlign: "left",
              border: `1px solid ${feeling === f ? COLORS.orange : COLORS.border}`,
              background: feeling === f ? COLORS.orangeDim : "transparent",
              color: feeling === f ? COLORS.text : COLORS.muted,
              fontSize: 13, cursor: "pointer", fontFamily: "inherit",
            }}>{f}</button>
          ))}
        </div>
      </Card>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 8, fontWeight: 600 }}>备注（可选）</div>
        <textarea
          value={notes} onChange={e => setNotes(e.target.value)}
          placeholder="今天练了什么重量？哪里酸？有没有不舒服？"
          rows={3}
          style={{
            width: "100%", background: COLORS.surface, border: `1px solid ${COLORS.border}`,
            borderRadius: 8, padding: "10px 12px", color: COLORS.text, fontSize: 13,
            fontFamily: "inherit", resize: "none", outline: "none", boxSizing: "border-box",
          }}
        />
      </Card>

      <button onClick={save} disabled={!type} style={{
        padding: "16px", borderRadius: 12, border: "none",
        background: type ? `linear-gradient(135deg, ${COLORS.orange}, #c0392b)` : COLORS.card,
        color: type ? "#fff" : COLORS.dim,
        fontWeight: 700, fontSize: 15, cursor: type ? "pointer" : "not-allowed",
        fontFamily: "inherit", transition: "all 0.2s",
      }}>
        {saved ? "✅ 已保存！" : "保存训练记录"}
      </button>
    </div>
  );
};

// ─── AI CHAT ──────────────────────────────────────────────────────────────────

const AIChat = ({ uid, profile, workouts }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const contextSummary = `用户信息：${USERS[uid].name}，${profile?.age || "未知"}岁，体重${profile?.weight || "未知"}kg，训练${profile?.trainYears || "未知"}年，目标：${profile?.goal || "未设定"}。最近训练：${workouts.slice(0, 5).map(w => `${w.date} ${w.type} ${w.duration}分钟`).join("；")}。`;

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");
    const newMsgs = [...messages, { role: "user", content: msg }];
    setMessages(newMsgs);
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT + "\n\n" + contextSummary,
          messages: newMsgs,
        }),
      });
      const data = await res.json();
      const reply = data.content?.find(b => b.type === "text")?.text || "网络问题，重试一下";
      setMessages([...newMsgs, { role: "assistant", content: reply }]);
    } catch {
      setMessages([...newMsgs, { role: "assistant", content: "网络出问题了" }]);
    }
    setLoading(false);
  };

  const chips = ["恢复太慢怎么办", "帮我看看计划", "饮食建议", "腿还在酸正常吗", "关节保护"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "16px 16px 8px", borderBottom: `1px solid ${COLORS.border}` }}>
        <div style={{ color: COLORS.text, fontSize: 18, fontWeight: 800 }}>🏋️ AI顾问</div>
        <div style={{ color: COLORS.muted, fontSize: 11, marginTop: 2 }}>已读取你的训练数据，可直接问</div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "16px" }}>
        {messages.length === 0 && (
          <div style={{ marginBottom: 16 }}>
            <Card style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 16, marginBottom: 6 }}>💪 兄弟，有什么问题直说</div>
              <div style={{ color: COLORS.muted, fontSize: 13, lineHeight: 1.7 }}>我已经看过你的训练记录了，直接说烦恼就行。</div>
            </Card>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {chips.map(c => (
                <button key={c} onClick={() => send(c)} style={{
                  padding: "7px 12px", borderRadius: 20,
                  background: COLORS.card, border: `1px solid ${COLORS.border}`,
                  color: COLORS.muted, fontSize: 12, cursor: "pointer", fontFamily: "inherit",
                }}>{c}</button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 12 }}>
            {m.role === "assistant" && <div style={{ width: 28, height: 28, borderRadius: "50%", background: `linear-gradient(135deg, ${COLORS.orange}, #c0392b)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, marginRight: 8, flexShrink: 0, marginTop: 2 }}>🏋️</div>}
            <div style={{
              maxWidth: "78%", padding: "11px 14px", fontSize: 13, lineHeight: 1.75,
              whiteSpace: "pre-wrap", wordBreak: "break-word",
              background: m.role === "user" ? `linear-gradient(135deg, ${COLORS.orange}, #c0392b)` : COLORS.card,
              color: COLORS.text,
              borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
              border: m.role === "user" ? "none" : `1px solid ${COLORS.border}`,
            }}>{m.content}</div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: `linear-gradient(135deg, ${COLORS.orange}, #c0392b)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🏋️</div>
            <div style={{ display: "flex", gap: 4, padding: "12px 14px", background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: "16px 16px 16px 4px" }}>
              {[0,1,2].map(i => <div key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: COLORS.orange, animation: "bounce 1.2s infinite", animationDelay: `${i*0.2}s` }} />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{ padding: "10px 16px 16px", borderTop: `1px solid ${COLORS.border}` }}>
        <div style={{ display: "flex", gap: 8, background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "8px 8px 8px 14px", alignItems: "flex-end" }}>
          <textarea
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            onInput={e => { e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 100) + "px"; }}
            placeholder="问问题…" rows={1}
            style={{ flex: 1, background: "none", border: "none", color: COLORS.text, fontSize: 13, fontFamily: "inherit", resize: "none", outline: "none", maxHeight: 100, overflowY: "auto" }}
          />
          <button onClick={() => send()} disabled={!input.trim() || loading} style={{
            width: 32, height: 32, borderRadius: 8, border: "none",
            background: input.trim() && !loading ? `linear-gradient(135deg, ${COLORS.orange}, #c0392b)` : COLORS.border,
            cursor: input.trim() && !loading ? "pointer" : "not-allowed", display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13" stroke="white" strokeWidth="2.5" strokeLinecap="round"/><path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── SOCIAL ───────────────────────────────────────────────────────────────────

const Social = ({ uid }) => {
  const otherId = uid === "ganjia" ? "bro" : "ganjia";
  const otherUser = USERS[otherId];
  const myUser = USERS[uid];
  const myWorkouts = store.get(getUserKey(uid, "workouts")) || [];
  const theirWorkouts = store.get(getUserKey(otherId, "workouts")) || [];

  const myStreak = (() => {
    let s = 0; const today = new Date();
    const dateSet = new Set(myWorkouts.map(w => w.date));
    for (let i = 0; i < 60; i++) {
      const d = new Date(today); d.setDate(today.getDate() - i);
      if (dateSet.has(d.toISOString().split("T")[0])) s++; else if (i > 0) break;
    }
    return s;
  })();

  const theirStreak = (() => {
    let s = 0; const today = new Date();
    const dateSet = new Set(theirWorkouts.map(w => w.date));
    for (let i = 0; i < 60; i++) {
      const d = new Date(today); d.setDate(today.getDate() - i);
      if (dateSet.has(d.toISOString().split("T")[0])) s++; else if (i > 0) break;
    }
    return s;
  })();

  const allFeed = [
    ...myWorkouts.slice(0, 6).map(w => ({ ...w, who: uid, user: myUser })),
    ...theirWorkouts.slice(0, 6).map(w => ({ ...w, who: otherId, user: otherUser })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

  return (
    <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ color: COLORS.text, fontSize: 20, fontWeight: 800 }}>兄弟互卷 🔥</div>

      <Card>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 12, fontWeight: 600 }}>连续打卡 PK</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{myUser.emoji}</div>
            <div style={{ color: COLORS.text, fontSize: 13, fontWeight: 700 }}>{myUser.name}</div>
            <div style={{ color: COLORS.orange, fontSize: 28, fontWeight: 900, marginTop: 4 }}>{myStreak}</div>
            <div style={{ color: COLORS.muted, fontSize: 10 }}>天</div>
          </div>
          <div style={{ color: COLORS.dim, fontSize: 20, fontWeight: 900 }}>VS</div>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{otherUser.emoji}</div>
            <div style={{ color: COLORS.text, fontSize: 13, fontWeight: 700 }}>{otherUser.name}</div>
            <div style={{ color: COLORS.gold, fontSize: 28, fontWeight: 900, marginTop: 4 }}>{theirStreak}</div>
            <div style={{ color: COLORS.muted, fontSize: 10 }}>天</div>
          </div>
        </div>
        <div style={{ marginTop: 12, background: COLORS.surface, borderRadius: 8, padding: "8px 12px", textAlign: "center" }}>
          <span style={{ color: COLORS.muted, fontSize: 12 }}>
            {myStreak > theirStreak
              ? `🏆 你领先 ${myStreak - theirStreak} 天，别松懈！`
              : myStreak < theirStreak
              ? `💪 哥们领先 ${theirStreak - myStreak} 天，追上去！`
              : "🤝 并驾齐驱，继续保持！"}
          </span>
        </div>
      </Card>

      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ color: COLORS.muted, fontSize: 10 }}>你 · 总训练</div>
            <div style={{ color: COLORS.orange, fontSize: 22, fontWeight: 800 }}>{myWorkouts.length}</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ color: COLORS.muted, fontSize: 10 }}>你 · 本周</div>
            <div style={{ color: COLORS.orange, fontSize: 22, fontWeight: 800 }}>{myWorkouts.filter(w => (new Date() - new Date(w.date)) / 86400000 <= 7).length}</div>
          </div>
          <div style={{ width: 1, background: COLORS.border }} />
          <div style={{ textAlign: "center" }}>
            <div style={{ color: COLORS.muted, fontSize: 10 }}>哥们 · 总训练</div>
            <div style={{ color: COLORS.gold, fontSize: 22, fontWeight: 800 }}>{theirWorkouts.length}</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ color: COLORS.muted, fontSize: 10 }}>哥们 · 本周</div>
            <div style={{ color: COLORS.gold, fontSize: 22, fontWeight: 800 }}>{theirWorkouts.filter(w => (new Date() - new Date(w.date)) / 86400000 <= 7).length}</div>
          </div>
        </div>
      </Card>

      <div>
        <div style={{ color: COLORS.muted, fontSize: 11, marginBottom: 10, fontWeight: 600 }}>最新动态</div>
        {allFeed.map((w, i) => (
          <div key={i} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 10, display: "flex", gap: 10, alignItems: "center" }}>
            <div style={{ fontSize: 22, flexShrink: 0 }}>{w.user.emoji}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: w.who === uid ? COLORS.orange : COLORS.gold, fontWeight: 700, fontSize: 13 }}>{w.user.name}</span>
                <span style={{ color: COLORS.dim, fontSize: 11 }}>{w.date}</span>
              </div>
              <div style={{ color: COLORS.text, fontSize: 13, marginTop: 2 }}>{w.type} · {w.duration}分钟</div>
              {w.feeling && <div style={{ fontSize: 12, marginTop: 2 }}>{w.feeling}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── PROFILE ──────────────────────────────────────────────────────────────────

const Profile = ({ uid, profile, setProfile, onLogout }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(profile || {});

  const save = () => {
    store.set(getUserKey(uid, "profile"), form);
    setProfile(form);
    setEditing(false);
  };

  const fields = [
    { key: "age", label: "年龄", unit: "岁", type: "number" },
    { key: "weight", label: "体重", unit: "kg", type: "number" },
    { key: "height", label: "身高", unit: "cm", type: "number" },
    { key: "trainYears", label: "训练年限", unit: "年", type: "number" },
    { key: "sleepHours", label: "平均睡眠", unit: "小时", type: "number" },
  ];
  const goals = ["增肌减脂", "力量提升", "耐力提升", "保持健康", "减重"];

  return (
    <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ color: COLORS.text, fontSize: 20, fontWeight: 800 }}>个人设置 ⚙️</div>
        <button onClick={() => editing ? save() : setEditing(true)} style={{
          padding: "8px 16px", borderRadius: 8, border: "none",
          background: editing ? `linear-gradient(135deg, ${COLORS.orange}, #c0392b)` : COLORS.card,
          color: editing ? "#fff" : COLORS.muted, fontSize: 13, cursor: "pointer", fontFamily: "inherit",
          border: editing ? "none" : `1px solid ${COLORS.border}`,
        }}>{editing ? "保存" : "编辑"}</button>
      </div>

      <Card>
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>{USERS[uid].emoji}</div>
          <div style={{ color: COLORS.text, fontSize: 18, fontWeight: 700 }}>{USERS[uid].name}</div>
        </div>
        {fields.map(f => (
          <div key={f.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ color: COLORS.muted, fontSize: 13 }}>{f.label}</span>
            {editing
              ? <input type={f.type} value={form[f.key] || ""} onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "6px 10px", color: COLORS.text, fontSize: 13, width: 80, textAlign: "right", outline: "none", fontFamily: "inherit" }} />
              : <span style={{ color: COLORS.text, fontWeight: 600, fontSize: 13 }}>{profile?.[f.key] || "--"} {f.unit}</span>
            }
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: COLORS.muted, fontSize: 13 }}>训练目标</span>
          {editing
            ? <select value={form.goal || ""} onChange={e => setForm({ ...form, goal: e.target.value })}
              style={{ background: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "6px 10px", color: COLORS.text, fontSize: 13, outline: "none", fontFamily: "inherit" }}>
              {goals.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
            : <span style={{ color: COLORS.text, fontWeight: 600, fontSize: 13 }}>{profile?.goal || "--"}</span>
          }
        </div>
      </Card>

      <button onClick={onLogout} style={{
        padding: "14px", borderRadius: 12, border: `1px solid ${COLORS.border}`,
        background: "transparent", color: COLORS.muted, fontSize: 14,
        cursor: "pointer", fontFamily: "inherit",
      }}>退出登录</button>
    </div>
  );
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

export default function IronBros() {
  const [uid, setUid] = useState(null);
  const [tab, setTab] = useState("home");
  const [workouts, setWorkouts] = useState([]);
  const [profile, setProfileState] = useState(null);

  const loadData = (userId) => {
    seedWorkouts(userId);
    seedProfile(userId);
    setWorkouts(store.get(getUserKey(userId, "workouts")) || []);
    setProfileState(store.get(getUserKey(userId, "profile")));
  };

  const login = (userId) => {
    setUid(userId);
    loadData(userId);
    setTab("home");
  };

  const logout = () => { setUid(null); setTab("home"); };
  const setProfile = (p) => { setProfileState(p); };
  const refreshWorkouts = () => setWorkouts(store.get(getUserKey(uid, "workouts")) || []);

  const tabs = [
    { id: "home",   icon: "📊", label: "总览" },
    { id: "log",    icon: "✏️",  label: "记录" },
    { id: "ai",     icon: "🤖", label: "AI顾问" },
    { id: "social", icon: "🔥", label: "互卷" },
    { id: "profile",icon: "⚙️", label: "设置" },
  ];

  if (!uid) return <LoginScreen onLogin={login} />;

  return (
    <div style={{
      minHeight: "100vh", background: COLORS.bg, maxWidth: 480, margin: "0 auto",
      fontFamily: "'Inter','PingFang SC','Microsoft YaHei',sans-serif",
      display: "flex", flexDirection: "column", position: "relative",
    }}>
      <style>{`
        @keyframes bounce { 0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-7px)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.border}; border-radius: 2px; }
        select option { background: ${COLORS.surface}; }
      `}</style>

      {/* Header */}
      <div style={{ padding: "14px 16px 10px", borderBottom: `1px solid ${COLORS.border}`, display: "flex", alignItems: "center", gap: 10, background: COLORS.bg, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg, ${COLORS.orange}, #c0392b)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🏋️</div>
        <div style={{ color: COLORS.text, fontSize: 16, fontWeight: 800, letterSpacing: "-0.5px" }}>铁哥们 Pro</div>
        <div style={{ marginLeft: "auto", fontSize: 20 }}>{USERS[uid].emoji}</div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", paddingBottom: 80 }}>
        {tab === "home"    && <Dashboard uid={uid} workouts={workouts} profile={profile} />}
        {tab === "log"     && <LogWorkout uid={uid} onSave={refreshWorkouts} />}
        {tab === "ai"      && <AIChat uid={uid} profile={profile} workouts={workouts} />}
        {tab === "social"  && <Social uid={uid} />}
        {tab === "profile" && <Profile uid={uid} profile={profile} setProfile={setProfile} onLogout={logout} />}
      </div>

      {/* Bottom nav */}
      <div style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 480,
        background: COLORS.bg, borderTop: `1px solid ${COLORS.border}`,
        display: "flex", zIndex: 20,
      }}>
        {tabs.map(t => <Tab key={t.id} {...t} active={tab === t.id} onClick={() => setTab(t.id)} />)}
      </div>
    </div>
  );
}
