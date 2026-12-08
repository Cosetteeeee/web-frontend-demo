import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import '../styles.css';
import AppShell from '../shell/AppShell.jsx';
import lessonData from '../../data/d1.json';

export function mountPage(page, Page) {
  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <AppShell page={page} Page={Page} lesson={lessonData} />
    </React.StrictMode>,
  );
}
