import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { loadAccent, applyAccent } from './theme.js';

applyAccent(loadAccent()); // set before first paint so there is no flash of the default color

createRoot(document.getElementById('root')).render(<App />);
