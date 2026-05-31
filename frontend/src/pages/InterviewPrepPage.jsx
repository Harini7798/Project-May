import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

export default function InterviewPrepPage() {
  const [role, setRole] = useState('Software Engineer');
  const [questions, setQuestions] = useState([]);
  const [message, setMessage] = useState('');

  const load = useCallback(() => {
    api.get('/interview/questions', { params: { role } }).then((res) => setQuestions(res.data));
  }, [role]);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async () => {
    await api.post('/interview/generate', { role });
    load();
  };

  const bookmark = async (questionId) => {
    try {
      await api.post('/interview/bookmarks', { question_id: questionId });
      setMessage('Question bookmarked successfully.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to bookmark question.');
    }
  };

  return (
    <main className="page">
      <h2>AI Interview Preparation</h2>
      <section className="card">
        {message && <p>{message}</p>}
        <div className="row">
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option>Software Engineer</option>
            <option>Data Analyst</option>
            <option>Data Scientist</option>
            <option>Full Stack Developer</option>
            <option>Frontend Developer</option>
          </select>
          <button type="button" onClick={generate}>Generate Questions</button>
          <button type="button" onClick={load}>Refresh</button>
        </div>
        <ul>
          {questions.map((item) => (
            <li key={item.id}>
              [{item.question_type}] {item.question}
              <button type="button" onClick={() => bookmark(item.id)}>Bookmark</button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
