import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { signInWithEmailAndPassword, onAuthStateChanged, signOut, updatePassword } from 'firebase/auth'
import { collection, doc, onSnapshot, addDoc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { auth, db, MEMBERS } from './firebase'
import './index.css'

const NAMES = Object.keys(MEMBERS)
const day = (d = new Date()) => d.toLocaleDateString('en-CA') // local YYYY-MM-DD
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return day(d) }
const fail = e => alert(e.message)

function streaks(acts) {
  const set = new Set(acts.map(a => a.date))
  let current = 0, i = set.has(day()) ? 0 : 1
  while (set.has(ago(i++))) current++
  let longest = 0, run = 0, prev
  for (const d of [...set].sort()) {
    const t = Date.parse(d)
    run = t - prev === 864e5 ? run + 1 : 1
    prev = t; longest = Math.max(longest, run)
  }
  return { current, longest, days: set.size }
}

function useCol(name) {
  const [rows, set] = useState(null)
  useEffect(() => onSnapshot(collection(db, name), s => set(s.docs.map(d => ({ id: d.id, ...d.data() }))), fail), [name])
  return rows
}

const submit = fn => async e => {
  e.preventDefault()
  const form = e.target
  try { await fn(Object.fromEntries(new FormData(form))); form.reset() } catch (x) { fail(x) }
}
const Bars = ({ v }) => <div className="bar"><i style={{ width: v + '%' }} /></div>


function Login() {
  return (
    <form
      className="card max-w-sm mx-auto mt-20 space-y-3"
      onSubmit={submit(f =>
        signInWithEmailAndPassword(
          auth,
          f.username.trim().toLowerCase(),
          f.password
        )
      )}
    >
      <h1>🌱 FBuliders</h1>

      <input
        name="username"
        type="email"
        placeholder="Email Address"
        required
      />

      <input
        name="password"
        type="password"
        placeholder="Password"
        required
      />

      <button>Log in</button>
    </form>
  )
}


function Main({ uid }) {
  const users = useCol('users'), topics = useCol('topics'), acts = useCol('activities')
  const [page, setPage] = useState('Dashboard')
  if (!users || !topics || !acts) return <p className="p-10">Opening FBuliders…</p>

  const profile = id => users.find(u => u.id === id) || {}
  const mine = topics.filter(t => t.owner === uid)
  const who = id => NAMES.find(n => MEMBERS[n] === id)
  const record = (batch, text, extra) => batch.set(doc(collection(db, 'activities')),
    { owner: uid, text, date: day(), at: Date.now(), minutes: 0, ...extra })

  const week = [6, 5, 4, 3, 2, 1, 0].map(n => {
    const row = { d: ago(n).slice(5) }
    NAMES.forEach(k => row[k] = acts.filter(a => a.owner === MEMBERS[k] && a.date === ago(n)).reduce((s, a) => s + a.minutes, 0) / 60)
    return row
  })

  const addTopic = submit(async f => {
    const b = writeBatch(db), current = +f.current
    b.set(doc(collection(db, 'topics')), { owner: uid, name: f.name, category: f.category, start: current, current, target: +f.target, status: 'Learning' })
    record(b, `started learning ${f.name}`)
    await b.commit()
  })

  const change = (t, patch, text) => {
    const b = writeBatch(db)
    b.update(doc(db, 'topics', t.id), patch)
    record(b, text, { topic: t.id })
    b.commit().catch(fail)
  }

  const saveProfile = submit(async f => {
    const data = { displayName: f.displayName, bio: f.bio }
    if (f.photo.size) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.photo.type)) throw Error('Use JPG, PNG or WEBP')
      const img = await createImageBitmap(f.photo)
      const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 })
      const s = Math.min(img.width, img.height)
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256)
      data.photo = c.toDataURL('image/jpeg', 0.8)
    }
    await setDoc(doc(db, 'users', uid), data, { merge: true })
    if (f.password) await updatePassword(auth.currentUser, f.password)
    alert('Profile saved')
  })

  return <main className="max-w-4xl mx-auto p-4 space-y-4">
    <nav className="flex flex-wrap gap-2 items-center">
      <b className="mr-auto text-xl">🌱 FBuliders</b>
      {['Dashboard', 'My Learning', 'Settings'].map(p => <button key={p} onClick={() => setPage(p)} aria-current={page === p}>{p}</button>)}
      <button onClick={() => signOut(auth)}>Log out</button>
    </nav>

    {page === 'Dashboard' && <>
      <header className="text-center py-4">
        <h1>Welcome, ABI & HARI!</h1>
        <p>Two minds. Two journeys. One shared goal — Keep Growing.</p>
        <div className="text-4xl mt-2">👩‍🎓📚✏️🌸👨‍🎓</div>
      </header>
      <div className="grid sm:grid-cols-2 gap-4">{NAMES.map(n => {
        const id = MEMBERS[n], p = profile(id), a = acts.filter(x => x.owner === id), t = topics.filter(x => x.owner === id), s = streaks(a)
        const avg = t.length ? Math.round(t.reduce((m, x) => m + x.current, 0) / t.length) : 0
        return <section key={n} className="card space-y-2">
          {p.photo && <img src={p.photo} alt={n} className="w-20 h-20 rounded-full" />}
          <h2>{p.displayName || n}</h2><p>{p.bio}</p>
          <p><span className="flame">🔥</span> {s.current} day streak (longest {s.longest})</p>
          <p>{(a.reduce((m, x) => m + x.minutes, 0) / 60).toFixed(1)} hours, {s.days} active days</p>
          <p>{t.filter(x => x.status === 'Completed').length} completed, overall {avg}%</p><Bars v={avg} />
          {t.map(x => <div key={x.id}>{x.name}: {x.current}% ({x.status})<Bars v={x.current} /></div>)}
        </section>
      })}</div>
      <section className="card"><h2>Hours this week</h2>
        <ResponsiveContainer height={220}><BarChart data={week}><XAxis dataKey="d" /><YAxis /><Tooltip /><Legend />
          <Bar dataKey="ABI" fill="#405B45" /><Bar dataKey="HARI" fill="#B96E50" /></BarChart></ResponsiveContainer>
      </section>
      <section className="card"><h2>Recent activity</h2>
        {!acts.length && <p>Nothing yet. Add a topic in My Learning.</p>}
        {[...acts].sort((a, b) => b.at - a.at).slice(0, 15).map(a => <p key={a.id}>{a.date}: <b>{who(a.owner)}</b> {a.text}</p>)}
      </section>
    </>}

    {page === 'My Learning' && <>
      <form onSubmit={addTopic} className="card grid sm:grid-cols-2 gap-2"><h2>Add a topic</h2><span />
        <input name="name" placeholder="Topic name" required /><input name="category" placeholder="Category" />
        <input name="current" type="number" min="0" max="100" placeholder="Current knowledge %" required />
        <input name="target" type="number" min="0" max="100" placeholder="Target %" required />
        <button>Add topic</button>
      </form>
      {mine.map(t => <section key={t.id} className="card space-y-2">
        <h2>{t.name} ({t.status})</h2>
        <p>Started {t.start}%, now {t.current}%, target {t.target}%</p><Bars v={t.current} />
        <form className="flex gap-2" onSubmit={submit(async f => change(t, { current: +f.v }, `updated ${t.name}: ${t.current}% → ${f.v}%`))}>
          <input name="v" type="number" min="0" max="100" placeholder="New %" required /><button>Update</button>
        </form>
        <select value={t.status} onChange={e => change(t, { status: e.target.value }, `marked ${t.name} as ${e.target.value}`)}>
          <option>Learning</option><option>Paused</option><option>Completed</option></select>
        <button onClick={() => window.confirm(`Delete ${t.name}?`) && deleteDoc(doc(db, 'topics', t.id)).catch(fail)}>Delete topic</button>
      </section>)}
      <form className="card space-y-2" onSubmit={submit(f => addDoc(collection(db, 'activities'),
        { owner: uid, date: day(), at: Date.now(), topic: f.topic, minutes: +f.minutes,
          text: `studied ${mine.find(t => t.id === f.topic)?.name}: ${f.note}` }))}>
        <h2>Today’s journal and study time</h2>
        <select name="topic" required><option value="">Choose a topic</option>{mine.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <input name="minutes" type="number" min="1" max="1440" placeholder="Minutes studied" required />
        <textarea name="note" placeholder="What did you learn, and what was difficult?" required />
        <button>Save entry</button>
      </form>
    </>}

    {page === 'Settings' && <form onSubmit={saveProfile} className="card space-y-2"><h2>Your profile</h2>
      <input name="displayName" placeholder="Display name" defaultValue={profile(uid).displayName || who(uid)} required />
      <textarea name="bio" placeholder="Bio" defaultValue={profile(uid).bio} />
      <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      <input name="password" type="password" minLength="6" placeholder="New password (optional)" />
      <button>Save profile</button>
    </form>}
    <footer className="text-center py-4">FBuliders, a shared study journal</footer>
  </main>
}

function App() {
  const [user, set] = useState()
  useEffect(() => onAuthStateChanged(auth, set), [])
  if (user === undefined) return <p className="p-10">Opening FBuliders…</p>
  if (!user) return <Login />
  if (!Object.values(MEMBERS).includes(user.uid)) return <p className="p-10">This space is private. <button onClick={() => signOut(auth)}>Log out</button></p>
  return <Main uid={user.uid} />
}
createRoot(document.getElementById('root')).render(<App />)
