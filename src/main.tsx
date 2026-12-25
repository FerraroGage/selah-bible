import './components/InstallHelp.tsx'; // first, so it catches the browser's install prompt
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles.css';
import { startNav } from './lib/nav.ts';
import { startPlatform } from './lib/platform.ts';
import { getState } from './lib/store.ts';

if (!location.hash) history.replaceState(null, '', `#/${getState().start}`); // open on the screen they chose
startNav();
startPlatform();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
