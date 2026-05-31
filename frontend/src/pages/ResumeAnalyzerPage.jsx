import { useEffect, useState } from 'react';
import api from '../services/api';

export default function ResumeAnalyzerPage() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = () => {
    api.get('/resume/history').then((res) => setHistory(res.data));
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (!file) return;

    const formData = new FormData();
    formData.append('resume', file);
    setLoading(true);
    try {
      const { data } = await api.post('/resume/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(data);
      loadHistory();
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page">
      <h2>AI Resume Analyzer</h2>
      <form className="card form" onSubmit={submit}>
        <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <button type="submit" disabled={loading}>{loading ? 'Analyzing...' : 'Analyze Resume'}</button>
      </form>

      {result && (
        <section className="card">
          <h3>Latest Score: {result.score}</h3>
          <p>Missing Skills: {(result.missing_skills || []).join(', ') || 'None'}</p>
        </section>
      )}

      <section className="card">
        <h3>Analysis History</h3>
        <ul>
          {history.map((item) => (
            <li key={item.id}>{item.filename} - {item.score}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
