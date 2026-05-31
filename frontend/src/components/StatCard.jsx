export default function StatCard({ title, value }) {
  return (
    <article className="card">
      <h3>{title}</h3>
      <p className="stat-value">{value}</p>
    </article>
  );
}
