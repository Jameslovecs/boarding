import React, { Component, type ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/fraunces/latin-400.css';
import '@fontsource/fraunces/latin-400-italic.css';
import App from './App';
import './styles.css';
class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  render() { return this.state.error ? <div className="crash-screen"><h1>Let’s try that again.</h1><p>Boarding ran into a problem. Reloading won’t erase your saved travel kit.</p><button onClick={() => location.reload()}>Reload Boarding</button><a href="https://github.com/Jameslovecs/boarding/issues">Report this issue</a></div> : this.props.children; }
}
ReactDOM.createRoot(document.getElementById('root')!).render(<ErrorBoundary><App/></ErrorBoundary>);
