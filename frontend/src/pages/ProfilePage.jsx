import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import api from '../services/api';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState(user?.target_role || '');

  const save = async (event) => {
    event.preventDefault();
    await api.put('/auth/profile', { name, target_role: targetRole });
    const { data } = await api.get('/auth/profile');
    setUser(data);
  };

  return (
    <main className="page">
      <h2>Profile Management</h2>
      <form className="card form" onSubmit={save}>
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Target role" />
        <button type="submit">Save Profile</button>
      </form>
    </main>
  );
}
