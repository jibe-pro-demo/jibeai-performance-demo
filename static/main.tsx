import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../src/app/App';
import '../src/styles/index.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('JibeAI application root was not found.');
}

createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
