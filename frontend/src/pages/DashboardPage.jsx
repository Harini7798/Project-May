import { useEffect, useState } from 'react';
import StatCard from '../components/StatCard';
import api from '../services/api';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/dashboard/').then((res) => setStats(res.data));
  }, []);

  if (!stats) return <div className="card">Loading dashboard...</div>;

  return (
    <main className="page">
      <h2>Placement Readiness Dashboard</h2>
      <section className="grid">
        <StatCard title="Overall Readiness" value={`${stats.readiness_score}%`} />
        <StatCard title="Aptitude" value={`${stats.aptitude_score}%`} />
        <StatCard title="Coding" value={`${stats.coding_score}%`} />
        <StatCard title="Resume" value={`${stats.resume_score}%`} />
        <StatCard title="Interview" value={`${stats.interview_score}%`} />
      </section>
      <section className="card">
        <h3>Quick Analytics</h3>
        {Object.entries(stats).map(([name, value]) => (
          <div key={name} className="bar-row">
            <span>{name.replace('_', ' ')}</span>
            <progress max="100" value={Math.max(0, Math.min(100, value))} />
          </div>
        ))}
      </section>
    </main>
  );
}
