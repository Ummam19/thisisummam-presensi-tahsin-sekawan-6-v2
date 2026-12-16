function RecapCard({ person }: { person: ParticipantRecap }) {
  const stats = [
    { key: "hadir", label: "Hadir", value: person.hadir, hot: "is-hadir" },
    { key: "izin", label: "Izin", value: person.izin, hot: "" },
    { key: "sakit", label: "Sakit", value: person.sakit, hot: "" },
    { key: "alpa", label: "Alpa", value: person.alpa, hot: "is-alpa" },
  ] as const;

  return (
    <article className="recap">
      <h3 className="recap-name">
        {person.nameless ? "Tanpa nama" : person.name}
      </h3>
      <dl className="recap-stats">
        {stats.map((stat) => (
          <div key={stat.key} className={stat.value > 0 ? stat.hot : "is-zero"}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
