import React from 'react';
import { createRoot } from 'react-dom/client';
import 'mothership-ds/styles.css';
import './style.css';
import { App } from './ui/App.tsx';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
