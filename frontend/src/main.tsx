import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/dm-sans';
import './index.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/ui-extensions.css';
import './styles/shell.css';
import './styles/pages.css';
import './styles/studio.css';
import './styles/builder.css';
import './styles/walkthrough.css';
import './styles/storefront.css';
import './styles/brand.css';
import './styles/glass.css';
import './styles/analytics.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
