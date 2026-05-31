import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

export default function QuestionBankPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [questions, setQuestions] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);

  const load = useCallback(() => {
    Promise.all([
      api.get('/interview/questions', { params: { search, role } }),
      api.get('/interview/bookmarks'),
    ]).then(([qRes, bRes]) => {
      setQuestions(qRes.data);
      setBookmarks(bRes.data);
    });
  }, [role, search]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleDone = async (bookmarkId, completed) => {
    await api.patch(`/interview/bookmarks/${bookmarkId}`, { completed: !completed });
    load();
  };

  return (
    <main className="page">
      <h2>Interview Question Bank</h2>
      <section className="card">
        <div className="row">
          <input value={search} placeholder="Search question text" onChange={(e) => setSearch(e.target.value)} />
          <input value={role} placeholder="Filter by role" onChange={(e) => setRole(e.target.value)} />
          <button type="button" onClick={load}>Search</button>
        </div>
        <ul>{questions.map((q) => <li key={q.id}>[{q.role}] {q.question}</li>)}</ul>
      </section>
      <section className="card">
        <h3>Bookmarked Questions</h3>
        <ul>
          {bookmarks.map((item) => (
            <li key={item.bookmark_id}>
              {item.question.question}
              <button type="button" onClick={() => toggleDone(item.bookmark_id, item.completed)}>
                {item.completed ? 'Mark Pending' : 'Mark Completed'}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
