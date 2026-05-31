import { useEffect, useState } from 'react';
import api from '../services/api';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/admin/stats'), api.get('/admin/users')]).then(([statsRes, usersRes]) => {
      setStats(statsRes.data);
      setUsers(usersRes.data);
    });
  }, []);

  return (
    <main className="page">
      <h2>Admin Panel</h2>
      {stats && (
        <section className="card">
          <p>Total Users: {stats.total_users}</p>
          <p>Aptitude Questions: {stats.total_aptitude_questions}</p>
          <p>Interview Questions: {stats.total_interview_questions}</p>
        </section>
      )}
      <section className="card">
        <h3>User Management</h3>
        <ul>{users.map((u) => <li key={u.id}>{u.name} ({u.role})</li>)}</ul>
      </section>
    </main>
  );
}
