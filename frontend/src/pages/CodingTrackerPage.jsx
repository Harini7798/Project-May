import { useEffect, useState } from 'react';
import api from '../services/api';

const defaultForm = {
  question_title: '',
  platform: 'LeetCode',
  difficulty: 'Easy',
  topic: 'Arrays',
  solved_on: new Date().toISOString().slice(0, 10),
};

export default function CodingTrackerPage() {
  const [form, setForm] = useState(defaultForm);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState('');

  const load = async () => {
    const [listRes, statRes] = await Promise.all([
      api.get('/coding/progress', { params: { search } }),
      api.get('/coding/stats'),
    ]);
    setRows(listRes.data);
    setStats(statRes.data);
  };

  useEffect(() => {
    (async () => {
      const [listRes, statRes] = await Promise.all([
        api.get('/coding/progress', { params: { search: '' } }),
        api.get('/coding/stats'),
      ]);
      setRows(listRes.data);
      setStats(statRes.data);
    })();
  }, []);

  const add = async (event) => {
    event.preventDefault();
    await api.post('/coding/progress', form);
    setForm(defaultForm);
    load();
  };

  return (
    <main className="page">
      <h2>Coding Progress Tracker</h2>
      <form className="card form" onSubmit={add}>
        <input value={form.question_title} placeholder="Question title" onChange={(e) => setForm({ ...form, question_title: e.target.value })} required />
        <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
          <option>LeetCode</option>
          <option>HackerRank</option>
          <option>CodeChef</option>
        </select>
        <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
        <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>
          <option>Arrays</option>
          <option>Strings</option>
          <option>DP</option>
          <option>Graphs</option>
          <option>Trees</option>
        </select>
        <input type="date" value={form.solved_on} onChange={(e) => setForm({ ...form, solved_on: e.target.value })} required />
        <button type="submit">Add Solved Question</button>
      </form>

      <section className="card">
        <div className="row">
          <input value={search} placeholder="Search by title" onChange={(e) => setSearch(e.target.value)} />
          <button type="button" onClick={load}>Apply Search</button>
        </div>
        {stats && (
          <p>
            Total Solved: {stats.total_solved} | Streak: {stats.coding_streak}
          </p>
        )}
        <ul>
          {rows.map((row) => (
            <li key={row.id}>{row.question_title} - {row.platform} - {row.topic} - {row.difficulty}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
