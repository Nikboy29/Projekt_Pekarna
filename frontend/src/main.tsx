import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/variables.css';
import './styles/main.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Element #root v index.html ne obstaja.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
