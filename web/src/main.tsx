import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// L'ancienne version gardait une copie de toutes les donnees dans le navigateur.
localStorage.removeItem('ecosousse_iot_state_v2');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
