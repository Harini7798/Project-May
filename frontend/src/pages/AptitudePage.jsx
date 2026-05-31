import { useEffect, useState } from 'react';
import api from '../services/api';

const defaultFilters = { category: 'Quantitative', difficulty: 'Easy' };

export default function AptitudePage() {
  const [filters, setFilters] = useState(defaultFilters);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const loadData = async () => {
    const [qRes, hRes] = await Promise.all([
      api.get('/aptitude/questions', { params: filters }),
      api.get('/aptitude/history'),
    ]);
    setQuestions(qRes.data);
    setHistory(hRes.data);
    setAnswers({});
    setResult(null);
  };

  useEffect(() => {
    (async () => {
      const [qRes, hRes] = await Promise.all([
        api.get('/aptitude/questions', { params: defaultFilters }),
        api.get('/aptitude/history'),
      ]);
      setQuestions(qRes.data);
      setHistory(hRes.data);
    })();
  }, []);

  const submit = async () => {
    const { data } = await api.post('/aptitude/attempt', {
      ...filters,
      answers,
      time_taken_seconds: 0,
    });
    setResult(data);
    loadData();
  };

  return (
    <main className="page">
      <h2>Aptitude Practice</h2>
      <section className="card">
        <div className="row">
          <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
            <option>Quantitative</option>
            <option>Logical Reasoning</option>
            <option>Verbal Ability</option>
          </select>
          <select value={filters.difficulty} onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
          <button type="button" onClick={loadData}>Load Questions</button>
        </div>

        {questions.map((q, index) => (
          <div key={q.id} className="question">
            <p>{index + 1}. {q.question}</p>
            {Object.entries(q.options).map(([key, val]) => (
              <label key={key}>
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  value={key}
                  checked={answers[q.id] === key}
                  onChange={() => setAnswers({ ...answers, [q.id]: key })}
                />
                {key}. {val}
              </label>
            ))}
          </div>
        ))}

        <button type="button" onClick={submit} disabled={!questions.length}>Submit Attempt</button>
        {result && <p>Score: {result.score}% ({result.correct}/{result.total})</p>}
      </section>

      <section className="card">
        <h3>Previous Attempts</h3>
        <ul>
          {history.map((item) => (
            <li key={item.id}>{item.category} - {item.difficulty} - {item.score}%</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
