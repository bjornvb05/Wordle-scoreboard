import React, { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { CalendarDays, ExternalLink, Plus, Trophy, X } from 'lucide-react';

const supabase = createClient('https://chmnilzefoczyvckdwer.supabase.co', 'sb_publishable_zAvichZ71-oyd9b30fxtxw_QEYtfDm1');
const WORDLE = 'https://www.nytimes.com/games/wordle/index.html';
const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function periodStart(period, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (period === 'month') d.setDate(1);
  return d;
}
function previousRange(period, now = new Date()) {
  const end = periodStart(period, now);
  const begin = new Date(end);
  if (period === 'week') begin.setDate(begin.getDate() - 7);
  else begin.setMonth(begin.getMonth() - 1);
  return { from: localDate(begin), to: localDate(end), begin, end };
}
function rankScores(rows) {
  const m = new Map();
  rows.forEach(e => {
    const name = String(e.name || '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!m.has(key)) m.set(key, { name, played: 0, solved: 0, total: 0 });
    const p = m.get(key);
    p.played++;
    if (e.score !== 'X') { p.solved++; p.total += Number(e.score); }
  });
  return [...m.values()].map(p => ({ ...p, avg: p.solved ? p.total / p.solved : 99 }))
    .sort((a, b) => b.solved - a.solved || a.avg - b.avg || a.name.localeCompare(b.name));
}
function formatPrevious(period, range) {
  const short = d => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(d);
  if (period === 'month') return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(range.begin);
  const last = new Date(range.end); last.setDate(last.getDate() - 1);
  return `${short(range.begin)} – ${short(last)} ${last.getFullYear()}`;
}
function WinnersCard({ scores, period, today }) {
  const range = useMemo(() => previousRange(period, new Date(`${today}T12:00:00`)), [period, today]);
  const ranking = useMemo(() => rankScores(scores.filter(s => s.date >= range.from && s.date < range.to)), [scores, range.from, range.to]);
  const winners = ranking.length ? ranking.filter(p => p.solved === ranking[0].solved && p.avg === ranking[0].avg) : [];
  return <section className="winners-card">
    <div className="winners-heading"><Trophy size={21} color="#b8860b"/><h2>{period === 'week' ? 'Last week’s winner' : 'Last month’s winner'}</h2></div>
    <p className="date"><CalendarDays size={15}/>{formatPrevious(period, range)}</p>
    {winners.length ? <div className="winner-list">{winners.map(w => <div className="winner" key={w.name.toLowerCase()}>
      <span className="winner-trophy" aria-label="Trophy">🏆</span><div><strong>{w.name}</strong><small>{w.solved} solved · {w.played} played · {w.avg === 99 ? 'X/6' : w.avg.toFixed(1)} avg</small></div>
    </div>)}</div> : <p className="winner-empty">No scores recorded for this period yet.</p>}
  </section>;
}
export default function App() {
  const today = localDate();
  const [scores, setScores] = useState([]);
  const [period, setPeriod] = useState('day');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [score, setScore] = useState('');
  const [date, setDate] = useState(today);
  const [err, setErr] = useState('');
  async function load() {
    const { data, error } = await supabase.from('scores').select('id,name,score,played_on,created_at').order('created_at');
    if (error) setErr(error.message);
    else { setErr(''); setScores((data || []).map(r => ({ ...r, date: r.played_on }))); }
  }
  useEffect(() => {
    load();
    const c = supabase.channel('scores-live').on('postgres_changes', { event: '*', schema: 'public', table: 'scores' }, load).subscribe();
    return () => { supabase.removeChannel(c); };
  }, []);
  const filtered = useMemo(() => scores.filter(s => period === 'day' ? s.date === today : s.date >= localDate(periodStart(period)) && s.date <= today), [scores, period, today]);
  const board = useMemo(() => rankScores(filtered), [filtered]);
  const periodLabel = useMemo(() => {
    const now = new Date();
    const full = d => new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    const short = d => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(d);
    if (period === 'day') return full(now);
    if (period === 'month') return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(now);
    const a = periodStart('week', now); const b = new Date(a); b.setDate(b.getDate() + 6);
    return `${short(a)} – ${short(b)} ${b.getFullYear()}`;
  }, [period, today]);
  async function submit(e) {
    e.preventDefault();
    const { error } = await supabase.from('scores').insert({ name: name.trim(), score: String(score), played_on: date });
    if (error) { setErr(error.message); return; }
    await load(); setName(''); setScore(''); setOpen(false);
  }
  const title = period === 'day' ? 'Today’s scores' : period === 'week' ? 'This week' : 'This month';
  return <div><header><h1>Wordle Scores</h1></header><main>
    <section className="hero"><div className="tiles">{'WORDLE'.split('').map((x,i) => <b key={i} className={i < 3 ? 'g' : i === 3 ? 'y' : 'z'}>{x}</b>)}</div><h2>Shared Wordle leaderboard</h2><a href={WORDLE} target="_blank" rel="noreferrer">Play Wordle <ExternalLink size={16}/></a></section>
    <nav>{[['day','Daily'],['week','Weekly'],['month','Monthly']].map(([v,l]) => <button className={period === v ? 'on' : ''} onClick={() => setPeriod(v)} key={v}>{l}</button>)}</nav>
    <section className="board"><h2>{title}</h2><p className="date"><CalendarDays size={15}/>{periodLabel}</p>{!board.length ? <div className="empty"><Trophy/>No scores yet</div> : board.map((p,i) => <div className="row" key={p.name.toLowerCase()}><b>{i+1}</b><span><strong>{p.name}</strong><small>{p.solved} solved · {p.played} played</small></span><em>{p.avg === 99 ? 'X/6' : p.avg.toFixed(1)}</em></div>)}</section>
    <div className="hall-title"><Trophy size={20}/><h2>Hall of Fame</h2></div>
    <WinnersCard scores={scores} period="week" today={today}/>
    <WinnersCard scores={scores} period="month" today={today}/>
    {err && <p className="error-message">{err}</p>}
  </main>
  <button className="add" onClick={() => setOpen(true)}><Plus/>Enter score</button>
  {open && <div className="shade"><form onSubmit={submit}><button type="button" className="x" onClick={() => setOpen(false)}><X/></button><h2>Enter your score</h2><label>Name<input value={name} onChange={e => setName(e.target.value)} required/></label><div className="choices">{[1,2,3,4,5,6,'X'].map(n => <button key={n} type="button" className={score === String(n) ? 'sel' : ''} onClick={() => setScore(String(n))}>{n}</button>)}</div><label>Date<input type="date" max={today} value={date} onChange={e => setDate(e.target.value)}/></label>{err && <p>{err}</p>}<button className="save" disabled={!name || !score}>Save score</button></form></div>}
  </div>;
}
