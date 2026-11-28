import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <main className="mx-auto max-w-3xl p-10">
      <h1 className="text-3xl font-semibold">IBMS</h1>
      <p className="mt-4 text-slate-600">
        React, Vite and Tailwind are ready for development.
      </p>
    </main>
  </React.StrictMode>,
);
