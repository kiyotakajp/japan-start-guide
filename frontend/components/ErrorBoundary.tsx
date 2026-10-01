import { Component } from 'react';
import type { ErrorInfo, PropsWithChildren } from 'react';

export class ErrorBoundary extends Component<PropsWithChildren, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page render failed', error, info.componentStack);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main id="siteMain" className="container section" role="alert">
      <h1>Не удалось показать страницу</h1>
      <p>Обнови страницу. Сохранённые маршруты и данные аккаунта не удалены.</p>
      <button className="btn btn-primary" onClick={() => window.location.reload()}>Попробовать снова</button>
      <a className="btn btn-secondary" href="account.html">Открыть кабинет</a>
    </main>;
  }
}
