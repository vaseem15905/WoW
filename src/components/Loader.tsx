import Icon from "./Icon";

export default function Loader() {
  return (
    <main className="loader" role="status">
      <div className="loader-bubble">
        <Icon name="leaf" size={56} />
        <span className="dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </div>
      <p className="title">Words of Wisdom</p>
      <p className="loader-text">Gathering your days…</p>
    </main>
  );
}
