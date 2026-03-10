import { useState, useEffect } from "react";

// ── DATA ─────────────────────────────────────────────────────────────────────
const RUN_DAYS = [1, 4]; // Tuesday = index 1, Friday = index 4

const plan = {
  schedule: [
    {
      day: "Monday", label: "Push — Chest, Shoulders, Triceps", theme: "Strength", color: "#E8FF4A", icon: "💪",
      warmup: "5 min jump rope + arm circles + band pull-aparts x15",
      exercises: [
        { name: "Barbell Bench Press", sets: "4", reps: "6–8", note: "Primary strength builder" },
        { name: "Dumbbell Floor Press", sets: "3", reps: "10–12", note: "Upper chest & tricep lockout" },
        { name: "Seated Dumbbell Shoulder Press", sets: "3", reps: "10–12", note: "Overhead power for serves" },
        { name: "Lateral Raises", sets: "3", reps: "15", note: "Shoulder stability" },
        { name: "Tricep Rope Pushdowns", sets: "3", reps: "12–15", note: "Elbow extension for groundstrokes" },
        { name: "Close-Grip Bench Press", sets: "3", reps: "10", note: "Tricep mass & lockout" },
      ],
      finisher: "Rotator cuff circuit: 3x15 each (internal/external rotation with band)",
    },
    {
      day: "Tuesday", label: "Easy Run", theme: "Cardio", color: "#FF9F4A", icon: "🏃",
      isRun: true,
      tip: "Keep effort easy — you should be able to hold a full conversation. This supports recovery and builds your aerobic base.",
    },
    {
      day: "Wednesday", label: "Pull — Back, Biceps, Rear Delts", theme: "Strength", color: "#FF6B4A", icon: "🏋️",
      warmup: "5 min row machine + scapular retractions x15 + face pulls x20",
      exercises: [
        { name: "Weighted Pull-Ups", sets: "4", reps: "6–8", note: "King of back builders" },
        { name: "Barbell Bent-Over Row", sets: "4", reps: "8–10", note: "Total back thickness" },
        { name: "Single-Arm Dumbbell Row", sets: "3", reps: "10–12 each", note: "Unilateral balance" },
        { name: "Face Pulls", sets: "3", reps: "15–20", note: "Shoulder health & rear delts" },
        { name: "Barbell Curl", sets: "3", reps: "10–12", note: "Bicep mass" },
        { name: "Hammer Curls", sets: "3", reps: "12", note: "Brachialis + forearm strength" },
      ],
      finisher: "Forearm roller: 3 sets up + down (tennis grip endurance)",
    },
    {
      day: "Thursday", label: "Legs — Quads, Hamstrings, Glutes", theme: "Strength", color: "#B44AFF", icon: "🦵",
      warmup: "5 min bike + leg swings + glute bridges x20 + bodyweight squats x15",
      exercises: [
        { name: "Barbell Back Squat", sets: "4", reps: "6–8", note: "Foundation of leg power" },
        { name: "Romanian Deadlift", sets: "3", reps: "10–12", note: "Hamstring length & strength" },
        { name: "Bulgarian Split Squat", sets: "3", reps: "10 each leg", note: "Court lunge simulation" },
        { name: "Barbell Hack Squat", sets: "3", reps: "10–12", note: "Quad isolation, bar behind legs" },
        { name: "Nordic Hamstring Curl", sets: "3", reps: "8", note: "Injury prevention essential" },
        { name: "Calf Raises (single leg)", sets: "4", reps: "15 each", note: "Push-off power on court" },
      ],
      finisher: "Hip flexor stretch + IT band foam roll: 5 min total",
    },
    {
      day: "Friday", label: "Easy Run", theme: "Cardio", color: "#FF9F4A", icon: "🏃",
      isRun: true,
      tip: "End-of-week run. Keep it relaxed — legs may be tired from Thursday. Focus on consistent breathing and good form.",
    },
  ],
  tips: [
    { icon: "🥩", title: "Protein Target", body: "Aim for 0.8–1g per lb of bodyweight daily to support muscle growth." },
    { icon: "😴", title: "Sleep is Gains", body: "7–9 hours of sleep is non-negotiable. Growth hormone peaks during deep sleep." },
    { icon: "📈", title: "Progressive Overload", body: "Add 2.5–5 lbs or 1 extra rep each week on main lifts to keep growing." },
    { icon: "🎾", title: "Tennis Every Day", body: "You're already getting court time daily — the gym work will directly improve your speed, power, and endurance on court." },
    { icon: "💧", title: "Hydration", body: "Drink at least 3–4L daily. Between tennis and running, you're sweating a lot — add electrolytes." },
    { icon: "🔄", title: "Deload Week", body: "Every 4–6 weeks, reduce lifting volume by 40% for full recovery and super-compensation." },
  ],
};

// ── HELPERS ───────────────────────────────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().split("T")[0];
}
function loadStorage() {
  try {
    const raw = localStorage.getItem("tennis_workout_v2");
    if (raw) return JSON.parse(raw);
  } catch {}
  return { completed: {}, runs: {}, workoutDates: [] };
}
function saveStorage(data) {
  try { localStorage.setItem("tennis_workout_v2", JSON.stringify(data)); } catch {}
}
function calcStreak(dates) {
  if (!dates || dates.length === 0) return 0;
  const unique = [...new Set(dates)].sort().reverse();
  let streak = 0;
  let cursor = new Date(todayStr());
  for (const d of unique) {
    const date = new Date(d + "T12:00:00");
    const diff = Math.round((cursor - date) / 86400000);
    if (diff === 0 || diff === 1) { streak++; cursor = date; }
    else break;
  }
  return streak;
}
function pace(distMi, mins) {
  if (!distMi || !mins || distMi === 0) return null;
  const minsPerMile = mins / distMi;
  const m = Math.floor(minsPerMile);
  const s = Math.round((minsPerMile - m) * 60);
  return `${m}:${s.toString().padStart(2, "0")} /mi`;
}

// ── COMPONENT ─────────────────────────────────────────────────────────────────
export default function WorkoutPlan() {
  const [store, setStore] = useState(() => loadStorage());
  const [activeDay, setActiveDay] = useState(0);
  const [activeTab, setActiveTab] = useState("workout");
  const [runInput, setRunInput] = useState({ miles: "", minutes: "", notes: "" });

  const { completed, runs, workoutDates } = store;

  useEffect(() => { saveStorage(store); }, [store]);

  const day = plan.schedule[activeDay];
  const todayKey = todayStr();
  const dayCompKey = `${todayKey}_${activeDay}`;
  const isRunDay = !!day.isRun;

  // Lift day logic
  const todayDayDone = completed[dayCompKey] || {};
  const completedCount = !isRunDay ? day.exercises.filter((_, i) => !!todayDayDone[i]).length : 0;
  const progress = !isRunDay ? Math.round((completedCount / day.exercises.length) * 100) : 0;

  // Run day logic — runs keyed by `date_dayIdx`
  const todayRunKey = `${todayKey}_${activeDay}`;
  const todayRun = runs[todayRunKey] || null;

  const streak = calcStreak(workoutDates);

  function toggleExercise(exIdx) {
    const prev = completed[dayCompKey] || {};
    const wasOn = !!prev[exIdx];
    const updated = { ...prev, [exIdx]: !wasOn };
    const newCompleted = { ...completed, [dayCompKey]: updated };
    let newDates = [...workoutDates];
    if (!wasOn && !newDates.includes(todayKey)) newDates.push(todayKey);
    setStore(s => ({ ...s, completed: newCompleted, workoutDates: newDates }));
  }

  function markAllComplete() {
    const allDone = {};
    day.exercises.forEach((_, i) => { allDone[i] = true; });
    const newCompleted = { ...completed, [dayCompKey]: allDone };
    let newDates = [...workoutDates];
    if (!newDates.includes(todayKey)) newDates.push(todayKey);
    setStore(s => ({ ...s, completed: newCompleted, workoutDates: newDates }));
  }

  function logRun() {
    const mi = parseFloat(runInput.miles);
    const mn = parseFloat(runInput.minutes);
    if (!mi && !mn) return;
    const entry = { miles: mi || null, minutes: mn || null, notes: runInput.notes, date: todayKey };
    const newRuns = { ...runs, [todayRunKey]: entry };
    let newDates = [...workoutDates];
    if (!newDates.includes(todayKey)) newDates.push(todayKey);
    setStore(s => ({ ...s, runs: newRuns, workoutDates: newDates }));
    setRunInput({ miles: "", minutes: "", notes: "" });
  }

  function deleteRun(key) {
    const newRuns = { ...runs };
    delete newRuns[key];
    setStore(s => ({ ...s, runs: newRuns }));
  }

  // History
  const historyMap = {};
  Object.keys(completed).forEach(k => {
    const parts = k.split("_");
    if (parts.length !== 2) return;
    const [date, dIdx] = [parts[0], parseInt(parts[1])];
    const doneCount = Object.values(completed[k]).filter(Boolean).length;
    if (doneCount === 0) return;
    if (!historyMap[date]) historyMap[date] = { lifts: [], runs: [] };
    historyMap[date].lifts.push({ dayIdx: dIdx, doneCount, total: plan.schedule[dIdx]?.exercises.length || 0 });
  });
  Object.keys(runs).forEach(k => {
    const parts = k.split("_");
    if (parts.length !== 2) return;
    const [date, dIdx] = [parts[0], parseInt(parts[1])];
    const run = runs[k];
    if (!historyMap[date]) historyMap[date] = { lifts: [], runs: [] };
    historyMap[date].runs.push({ dayIdx: parseInt(dIdx), ...run });
  });
  const sortedHistoryDates = Object.keys(historyMap).sort().reverse().slice(0, 21);

  // All-time run stats
  const allRuns = Object.values(runs);
  const totalMiles = allRuns.reduce((a, r) => a + (r.miles || 0), 0);
  const totalRunMins = allRuns.reduce((a, r) => a + (r.minutes || 0), 0);

  return (
    <div style={{ minHeight: "100vh", background: "#0A0A0A", fontFamily: "'DM Mono','Courier New',monospace", color: "#F0EDE6" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Bebas+Neue&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 2px; }
        .tappable { cursor: pointer; border: none; background: transparent; transition: opacity 0.15s; }
        .tappable:hover { opacity: 0.72; }
        .ex-row { cursor: pointer; transition: background 0.15s; }
        .ex-row:hover { background: rgba(255,255,255,0.025) !important; }
        .run-input { background: #111; border: 1px solid #222; color: #F0EDE6; font-family: 'DM Mono', monospace; font-size: 13px; padding: 10px 12px; outline: none; width: 100%; }
        .run-input:focus { border-color: #FF9F4A; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        .fade { animation: fadeIn 0.28s ease forwards; }
      `}</style>

      {/* ════ HEADER ════ */}
      <div style={{ borderBottom: "1px solid #181818", padding: "22px 24px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
          <div>
            <div style={{ fontSize: "9px", letterSpacing: "4px", color: "#3a3a3a", marginBottom: "4px" }}>INTERMEDIATE · 5 DAYS/WEEK</div>
            <h1 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "clamp(26px,5vw,50px)", letterSpacing: "2px", lineHeight: 1 }}>
              TENNIS <span style={{ color: "#E8FF4A" }}>×</span> MUSCLE
            </h1>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <div style={{ border: `1px solid ${streak > 0 ? "#E8FF4A44" : "#181818"}`, padding: "10px 14px", textAlign: "center", background: streak > 0 ? "#E8FF4A08" : "transparent", minWidth: "72px" }}>
              <div style={{ fontFamily: "'Bebas Neue'", fontSize: "24px", color: streak > 0 ? "#E8FF4A" : "#2a2a2a" }}>
                {streak > 0 ? `${streak}🔥` : "0"}
              </div>
              <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a" }}>STREAK</div>
            </div>
            <div style={{ border: "1px solid #181818", padding: "10px 14px", textAlign: "center", minWidth: "72px" }}>
              <div style={{ fontFamily: "'Bebas Neue'", fontSize: "24px", color: "#FF9F4A" }}>{totalMiles > 0 ? `${totalMiles.toFixed(1)}` : "0"}</div>
              <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a" }}>TOTAL MI</div>
            </div>
            <div style={{ border: "1px solid #181818", padding: "10px 14px", textAlign: "center", minWidth: "72px" }}>
              <div style={{ fontFamily: "'Bebas Neue'", fontSize: "24px", color: "#4AE8C8" }}>{workoutDates.length}</div>
              <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a" }}>SESSIONS</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex" }}>
          {[["workout","WORKOUT"],["history","HISTORY"],["guidelines","GUIDELINES"]].map(([id, label]) => (
            <button key={id} className="tappable" onClick={() => setActiveTab(id)} style={{
              padding: "9px 18px", fontSize: "9px", letterSpacing: "2px",
              color: activeTab === id ? "#F0EDE6" : "#3a3a3a",
              borderBottom: activeTab === id ? "2px solid #E8FF4A" : "2px solid transparent",
            }}>{label}</button>
          ))}
        </div>
      </div>

      {/* ════ WORKOUT TAB ════ */}
      {activeTab === "workout" && (
        <div style={{ padding: "24px" }} className="fade" key={activeDay}>

          {/* Day selector */}
          <div style={{ display: "flex", gap: "5px", overflowX: "auto", paddingBottom: "4px", marginBottom: "24px" }}>
            {plan.schedule.map((d, i) => {
              const isRun = !!d.isRun;
              const runLogged = !!runs[`${todayKey}_${i}`];
              const comp = completed[`${todayKey}_${i}`] || {};
              const doneN = Object.values(comp).filter(Boolean).length;
              const allDone = !isRun && doneN === d.exercises.length;
              const anyDone = !isRun && doneN > 0;
              const complete = isRun ? runLogged : allDone;
              return (
                <button key={i} className="tappable" onClick={() => setActiveDay(i)} style={{
                  background: activeDay === i ? d.color : "#0D0D0D",
                  color: activeDay === i ? "#0A0A0A" : "#444",
                  border: `1px solid ${(anyDone || runLogged) ? d.color + "55" : "#181818"}`,
                  padding: "11px 13px", flexShrink: 0, textAlign: "center", position: "relative", minWidth: "58px",
                }}>
                  <div style={{ fontSize: "15px", marginBottom: "3px" }}>{complete ? "✅" : d.icon}</div>
                  <div style={{ fontSize: "8px", letterSpacing: "1px", fontWeight: 500 }}>{d.day.slice(0,3).toUpperCase()}</div>
                  {anyDone && !allDone && (
                    <div style={{ position: "absolute", bottom: "3px", left: "8px", right: "8px", height: "2px", background: "#1a1a1a" }}>
                      <div style={{ width: `${(doneN / d.exercises.length) * 100}%`, height: "100%", background: d.color }} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── RUN DAY VIEW ── */}
          {isRunDay && (
            <div className="fade">
              <div style={{ display: "inline-block", background: day.color, color: "#0A0A0A", fontSize: "8px", letterSpacing: "3px", padding: "3px 8px", marginBottom: "7px" }}>CARDIO</div>
              <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "clamp(18px,3.5vw,34px)", letterSpacing: "1px", lineHeight: 1.1, marginBottom: "18px" }}>{day.label}</h2>

              {/* Tip */}
              <div style={{ border: "1px solid #181818", borderLeft: `3px solid ${day.color}`, padding: "11px 14px", marginBottom: "20px" }}>
                <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#3a3a3a", marginBottom: "4px" }}>GUIDANCE</div>
                <div style={{ fontSize: "12px", color: "#666", lineHeight: 1.6 }}>{day.tip}</div>
              </div>

              {/* Existing log for today */}
              {todayRun && (
                <div style={{ border: `1px solid ${day.color}44`, background: `${day.color}08`, padding: "16px", marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ fontSize: "8px", letterSpacing: "3px", color: day.color, marginBottom: "12px" }}>TODAY'S RUN ✓</div>
                    <button className="tappable" onClick={() => deleteRun(todayRunKey)} style={{ fontSize: "9px", color: "#3a3a3a" }}>✕ DELETE</button>
                  </div>
                  <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
                    {todayRun.miles && (
                      <div>
                        <div style={{ fontFamily: "'Bebas Neue'", fontSize: "32px", color: "#F0EDE6", letterSpacing: "1px", lineHeight: 1 }}>{todayRun.miles}</div>
                        <div style={{ fontSize: "8px", color: "#3a3a3a", letterSpacing: "2px" }}>MILES</div>
                      </div>
                    )}
                    {todayRun.minutes && (
                      <div>
                        <div style={{ fontFamily: "'Bebas Neue'", fontSize: "32px", color: "#F0EDE6", letterSpacing: "1px", lineHeight: 1 }}>{todayRun.minutes}</div>
                        <div style={{ fontSize: "8px", color: "#3a3a3a", letterSpacing: "2px" }}>MINUTES</div>
                      </div>
                    )}
                    {todayRun.miles && todayRun.minutes && (
                      <div>
                        <div style={{ fontFamily: "'Bebas Neue'", fontSize: "32px", color: day.color, letterSpacing: "1px", lineHeight: 1 }}>{pace(todayRun.miles, todayRun.minutes)}</div>
                        <div style={{ fontSize: "8px", color: "#3a3a3a", letterSpacing: "2px" }}>AVG PACE</div>
                      </div>
                    )}
                  </div>
                  {todayRun.notes && <div style={{ fontSize: "11px", color: "#555", marginTop: "10px", lineHeight: 1.6 }}>{todayRun.notes}</div>}
                </div>
              )}

              {/* Log form */}
              {!todayRun && (
                <div style={{ border: "1px solid #181818", padding: "18px", marginBottom: "20px" }}>
                  <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#3a3a3a", marginBottom: "14px" }}>LOG TODAY'S RUN</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                    <div>
                      <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a", marginBottom: "5px" }}>DISTANCE (MI)</div>
                      <input className="run-input" type="number" min="0" step="0.1" placeholder="e.g. 3.2"
                        value={runInput.miles} onChange={e => setRunInput(r => ({ ...r, miles: e.target.value }))} />
                    </div>
                    <div>
                      <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a", marginBottom: "5px" }}>TIME (MIN)</div>
                      <input className="run-input" type="number" min="0" step="1" placeholder="e.g. 28"
                        value={runInput.minutes} onChange={e => setRunInput(r => ({ ...r, minutes: e.target.value }))} />
                    </div>
                  </div>
                  <div style={{ marginBottom: "12px" }}>
                    <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a", marginBottom: "5px" }}>NOTES (OPTIONAL)</div>
                    <input className="run-input" type="text" placeholder="How did it feel?"
                      value={runInput.notes} onChange={e => setRunInput(r => ({ ...r, notes: e.target.value }))} />
                  </div>
                  {/* Live pace preview */}
                  {runInput.miles && runInput.minutes && (
                    <div style={{ fontSize: "10px", color: day.color, marginBottom: "12px", letterSpacing: "1px" }}>
                      → Pace: {pace(parseFloat(runInput.miles), parseFloat(runInput.minutes))}
                    </div>
                  )}
                  <button className="tappable" onClick={logRun} style={{
                    width: "100%", border: `1px solid ${day.color}`, color: day.color,
                    padding: "12px", fontSize: "9px", letterSpacing: "2px",
                    background: `${day.color}0A`,
                  }}>✓ LOG RUN</button>
                </div>
              )}

              {/* Recent runs for this day slot */}
              {(() => {
                const recent = Object.entries(runs)
                  .filter(([k, v]) => k.endsWith(`_${activeDay}`) && k !== todayRunKey)
                  .sort((a, b) => b[0].localeCompare(a[0]))
                  .slice(0, 4);
                if (recent.length === 0) return null;
                return (
                  <div style={{ marginTop: "8px" }}>
                    <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#252525", marginBottom: "10px" }}>PREVIOUS {day.day.toUpperCase()} RUNS</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      {recent.map(([k, r]) => (
                        <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #141414", padding: "10px 12px" }}>
                          <div style={{ fontSize: "10px", color: "#3a3a3a" }}>{new Date(r.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
                          <div style={{ display: "flex", gap: "16px" }}>
                            {r.miles && <div style={{ fontSize: "11px", color: "#666" }}>{r.miles} mi</div>}
                            {r.minutes && <div style={{ fontSize: "11px", color: "#666" }}>{r.minutes} min</div>}
                            {r.miles && r.minutes && <div style={{ fontSize: "11px", color: day.color }}>{pace(r.miles, r.minutes)}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ── LIFT DAY VIEW ── */}
          {!isRunDay && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "18px", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <div style={{ display: "inline-block", background: day.color, color: "#0A0A0A", fontSize: "8px", letterSpacing: "3px", padding: "3px 8px", marginBottom: "7px" }}>{day.theme.toUpperCase()}</div>
                  <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "clamp(18px,3.5vw,34px)", letterSpacing: "1px", lineHeight: 1.1 }}>{day.label}</h2>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: "'Bebas Neue'", fontSize: "30px", color: progress === 100 ? day.color : "#252525", letterSpacing: "1px" }}>{progress}%</div>
                  <div style={{ width: "90px", height: "2px", background: "#181818", marginTop: "5px" }}>
                    <div style={{ width: `${progress}%`, height: "100%", background: day.color, transition: "width 0.4s ease" }} />
                  </div>
                </div>
              </div>

              <div style={{ border: "1px solid #181818", borderLeft: `3px solid ${day.color}`, padding: "11px 14px", marginBottom: "14px" }}>
                <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#3a3a3a", marginBottom: "4px" }}>WARM-UP</div>
                <div style={{ fontSize: "12px", color: "#666", lineHeight: 1.6 }}>{day.warmup}</div>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 48px 76px 1fr", fontSize: "8px", letterSpacing: "2px", color: "#252525", padding: "5px 12px", marginBottom: "2px" }}>
                  <div>EXERCISE</div><div>SETS</div><div>REPS</div><div>NOTE</div>
                </div>
                {day.exercises.map((ex, i) => {
                  const done = !!todayDayDone[i];
                  return (
                    <div key={i} className="ex-row" onClick={() => toggleExercise(i)} style={{
                      display: "grid", gridTemplateColumns: "1fr 48px 76px 1fr",
                      padding: "12px 12px", borderBottom: "1px solid #101010",
                      background: done ? `${day.color}07` : "transparent", alignItems: "center", gap: "6px",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                        <div style={{
                          width: "13px", height: "13px", flexShrink: 0,
                          border: `1px solid ${done ? day.color : "#252525"}`,
                          background: done ? day.color : "transparent",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "8px", color: "#0A0A0A",
                        }}>{done ? "✓" : ""}</div>
                        <span style={{ fontSize: "12px", color: done ? "#3a3a3a" : "#BEBAB2", textDecoration: done ? "line-through" : "none" }}>{ex.name}</span>
                      </div>
                      <div style={{ fontSize: "12px", color: done ? "#252525" : day.color }}>{ex.sets}</div>
                      <div style={{ fontSize: "11px", color: done ? "#252525" : "#555" }}>{ex.reps}</div>
                      <div style={{ fontSize: "10px", color: "#303030", lineHeight: 1.4 }}>{ex.note}</div>
                    </div>
                  );
                })}
              </div>

              <div style={{ border: "1px solid #181818", borderLeft: "3px solid #222", padding: "11px 14px", marginBottom: "18px" }}>
                <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#3a3a3a", marginBottom: "4px" }}>FINISHER / COOLDOWN</div>
                <div style={{ fontSize: "12px", color: "#666", lineHeight: 1.6 }}>{day.finisher}</div>
              </div>

              {progress < 100 ? (
                <button className="tappable" onClick={markAllComplete} style={{
                  width: "100%", border: `1px solid ${day.color}33`, color: day.color,
                  padding: "12px", fontSize: "9px", letterSpacing: "2px", marginBottom: "28px",
                }}>✓ MARK ENTIRE WORKOUT COMPLETE</button>
              ) : (
                <div style={{ border: `1px solid ${day.color}`, background: `${day.color}0A`, padding: "14px", textAlign: "center", marginBottom: "28px" }}>
                  <div style={{ fontSize: "22px", marginBottom: "4px" }}>🏆</div>
                  <div style={{ fontSize: "9px", letterSpacing: "3px", color: day.color }}>WORKOUT COMPLETE — GREAT WORK</div>
                </div>
              )}
            </>
          )}

          {/* Week strip */}
          <div style={{ borderTop: "1px solid #141414", paddingTop: "20px", paddingBottom: "36px" }}>
            <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#252525", marginBottom: "10px" }}>THIS WEEK</div>
            <div style={{ display: "flex", gap: "4px" }}>
              {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d, i) => {
                const s = plan.schedule[i];
                const isRun = s?.isRun;
                const runDone = !!runs[`${todayKey}_${i}`];
                const comp = completed[`${todayKey}_${i}`] || {};
                const pct = s && !isRun ? Math.round((Object.values(comp).filter(Boolean).length / s.exercises.length) * 100) : 0;
                const complete = isRun ? runDone : pct === 100;
                return (
                  <div key={i} style={{ flex: "1 1 36px", textAlign: "center", padding: "7px 3px", border: `1px solid ${s && (pct > 0 || runDone) ? s.color + "44" : "#141414"}`, background: s && (pct > 0 || runDone) ? s.color + "05" : "transparent" }}>
                    <div style={{ fontSize: "8px", color: "#2a2a2a", marginBottom: "4px" }}>{d.toUpperCase()}</div>
                    <div style={{ fontSize: "13px" }}>{i >= 5 ? "🛌" : complete ? "✅" : s?.icon}</div>
                    {s && !isRun && <div style={{ fontSize: "8px", color: pct > 0 ? s.color : "#1e1e1e", marginTop: "3px" }}>{pct > 0 ? `${pct}%` : "—"}</div>}
                    {isRun && <div style={{ fontSize: "8px", color: runDone ? s.color : "#1e1e1e", marginTop: "3px" }}>{runDone ? "DONE" : "—"}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ════ HISTORY TAB ════ */}
      {activeTab === "history" && (
        <div style={{ padding: "24px" }} className="fade">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#3a3a3a", marginBottom: "5px" }}>WORKOUT HISTORY</div>
              <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "28px", letterSpacing: "1px" }}>YOUR JOURNEY</h2>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <div style={{ border: `1px solid ${streak > 0 ? "#E8FF4A44" : "#181818"}`, padding: "9px 14px", textAlign: "center" }}>
                <div style={{ fontFamily: "'Bebas Neue'", fontSize: "22px", color: streak > 0 ? "#E8FF4A" : "#252525" }}>{streak > 0 ? `${streak}🔥` : "0"}</div>
                <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a" }}>STREAK</div>
              </div>
              <div style={{ border: "1px solid #181818", padding: "9px 14px", textAlign: "center" }}>
                <div style={{ fontFamily: "'Bebas Neue'", fontSize: "22px", color: "#FF9F4A" }}>{totalMiles.toFixed(1)}</div>
                <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a" }}>MILES</div>
              </div>
              <div style={{ border: "1px solid #181818", padding: "9px 14px", textAlign: "center" }}>
                <div style={{ fontFamily: "'Bebas Neue'", fontSize: "22px", color: "#4AE8C8" }}>{allRuns.length}</div>
                <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#3a3a3a" }}>RUNS</div>
              </div>
            </div>
          </div>

          {/* 30-day heatmap */}
          <div style={{ marginBottom: "32px" }}>
            <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#2a2a2a", marginBottom: "10px" }}>30-DAY ACTIVITY</div>
            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
              {Array.from({ length: 30 }).map((_, i) => {
                const d = new Date();
                d.setDate(d.getDate() - (29 - i));
                const ds = d.toISOString().split("T")[0];
                const hasLift = Object.keys(completed).some(k => k.startsWith(ds) && Object.values(completed[k]).some(Boolean));
                const hasRun = Object.keys(runs).some(k => k.startsWith(ds));
                const isToday = ds === todayStr();
                const bg = hasLift && hasRun ? "#E8FF4A" : hasLift ? "#4AE8C8" : hasRun ? "#FF9F4A" : "#141414";
                return (
                  <div key={i} title={ds} style={{ width: "22px", height: "22px", background: bg, border: isToday ? "1px solid #E8FF4A" : "1px solid transparent", opacity: (hasLift || hasRun) ? 1 : 0.4 }} />
                );
              })}
            </div>
            <div style={{ display: "flex", gap: "14px", marginTop: "8px", fontSize: "9px", color: "#2a2a2a", flexWrap: "wrap" }}>
              <span><span style={{ display: "inline-block", width: "10px", height: "10px", background: "#4AE8C8", verticalAlign: "middle", marginRight: "5px" }} />LIFT</span>
              <span><span style={{ display: "inline-block", width: "10px", height: "10px", background: "#FF9F4A", verticalAlign: "middle", marginRight: "5px" }} />RUN</span>
              <span><span style={{ display: "inline-block", width: "10px", height: "10px", background: "#E8FF4A", verticalAlign: "middle", marginRight: "5px" }} />BOTH</span>
            </div>
          </div>

          {/* Session log */}
          <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#2a2a2a", marginBottom: "12px" }}>SESSION LOG</div>
          {sortedHistoryDates.length === 0 ? (
            <div style={{ textAlign: "center", padding: "50px 20px", color: "#252525", fontSize: "11px", letterSpacing: "2px" }}>
              NO SESSIONS YET — START TODAY 💪
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", paddingBottom: "40px" }}>
              {sortedHistoryDates.map(date => {
                const entry = historyMap[date];
                const isToday = date === todayStr();
                const label = isToday ? "TODAY" : new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase();
                return (
                  <div key={date} style={{ border: `1px solid ${isToday ? "#E8FF4A33" : "#141414"}`, padding: "12px 14px", background: isToday ? "#E8FF4A04" : "transparent" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                      <span style={{ fontSize: "12px", color: isToday ? "#E8FF4A" : "#777" }}>{label}</span>
                    </div>
                    <div style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}>
                      {entry.lifts.map((s, j) => {
                        const d = plan.schedule[s.dayIdx];
                        if (!d) return null;
                        const pct = Math.round((s.doneCount / s.total) * 100);
                        return (
                          <div key={`l${j}`} style={{ display: "flex", alignItems: "center", gap: "8px", border: `1px solid ${d.color}33`, padding: "6px 10px", background: `${d.color}07` }}>
                            <span>{d.icon}</span>
                            <div>
                              <div style={{ fontSize: "8px", color: d.color, letterSpacing: "1px" }}>{d.theme.toUpperCase()}</div>
                              <div style={{ fontSize: "10px", color: "#444" }}>{s.doneCount}/{s.total} · {pct}%</div>
                            </div>
                          </div>
                        );
                      })}
                      {entry.runs.map((r, j) => (
                        <div key={`r${j}`} style={{ display: "flex", alignItems: "center", gap: "8px", border: "1px solid #FF9F4A33", padding: "6px 10px", background: "#FF9F4A07" }}>
                          <span>🏃</span>
                          <div>
                            <div style={{ fontSize: "8px", color: "#FF9F4A", letterSpacing: "1px" }}>RUN</div>
                            <div style={{ fontSize: "10px", color: "#444" }}>
                              {r.miles ? `${r.miles} mi` : ""}{r.miles && r.minutes ? " · " : ""}{r.minutes ? `${r.minutes} min` : ""}
                              {r.miles && r.minutes ? ` · ${pace(r.miles, r.minutes)}` : ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ════ GUIDELINES TAB ════ */}
      {activeTab === "guidelines" && (
        <div style={{ padding: "24px" }} className="fade">
          <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#3a3a3a", marginBottom: "5px" }}>PROGRAM GUIDELINES</div>
          <h2 style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: "28px", letterSpacing: "1px", marginBottom: "20px" }}>RULES OF THE GAME</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: "8px", marginBottom: "36px" }}>
            {plan.tips.map((t, i) => (
              <div key={i} style={{ border: "1px solid #181818", padding: "15px", background: "#0D0D0D" }}>
                <div style={{ fontSize: "20px", marginBottom: "8px" }}>{t.icon}</div>
                <div style={{ fontSize: "8px", letterSpacing: "2px", color: "#E8FF4A", marginBottom: "6px" }}>{t.title.toUpperCase()}</div>
                <div style={{ fontSize: "11px", color: "#4a4a4a", lineHeight: 1.7 }}>{t.body}</div>
              </div>
            ))}
          </div>
          <div style={{ borderTop: "1px solid #141414", paddingTop: "24px", paddingBottom: "40px" }}>
            <div style={{ fontSize: "8px", letterSpacing: "3px", color: "#2a2a2a", marginBottom: "14px" }}>WEEKLY STRUCTURE</div>
            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
              {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d, i) => {
                const s = plan.schedule[i];
                return (
                  <div key={i} style={{ flex: "1 1 76px", minWidth: "76px", border: `1px solid ${s ? s.color + "22" : "#141414"}`, padding: "11px 7px", textAlign: "center", background: s ? s.color + "05" : "transparent" }}>
                    <div style={{ fontSize: "8px", color: "#2a2a2a", marginBottom: "5px" }}>{d.toUpperCase()}</div>
                    <div style={{ fontSize: "16px", marginBottom: "5px" }}>{i >= 5 ? "🛌" : s?.icon}</div>
                    <div style={{ fontSize: "8px", color: s ? s.color : "#1e1e1e", letterSpacing: "1px" }}>
                      {i === 5 ? "TENNIS" : i === 6 ? "REST" : s?.isRun ? "RUN" : s?.theme.toUpperCase()}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: "10px", color: "#303030", marginTop: "10px", lineHeight: 1.8 }}>
              Saturday: tennis match or practice. Sunday: full rest, walk, or yoga.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}