import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <span className="eyebrow">Ошибка навигации</span>
      <h1 id="not-found-title">Страница не найдена</h1>
      <p>Адрес может быть устаревшим или у вашей роли нет доступа к этому разделу.</p>
      <Link className="button button-primary" to="/">Вернуться на главную</Link>
    </section>
  );
}
