import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/im-fell-french-canon/400.css';
import '@fontsource/im-fell-french-canon/400-italic.css';
import '@fontsource/im-fell-english-sc/400.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import './features/fx/fx.css';
import { initNightVision } from './features/fx/nightVision.js';

initNightVision();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
