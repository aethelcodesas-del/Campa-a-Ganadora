import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {MotionConfig} from 'motion/react';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ConfirmDialogProvider } from './components/common/ConfirmModal';
import { initColorMode } from './utils/themeColorMode';
import { initAppleTheme } from './utils/appleTheme';
import { IOS_SPRING } from './utils/appleMotion';
import '@fontsource-variable/inter';
import './index.css';

// Inicializar modo de color (Color Establecido vs Blanco) y paleta Apple iOS antes del primer render
initColorMode();
initAppleTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user" transition={IOS_SPRING.gentle}>
      <ErrorBoundary moduleName="Aplicación Principal">
        <ConfirmDialogProvider>
          <App />
        </ConfirmDialogProvider>
      </ErrorBoundary>
    </MotionConfig>
  </StrictMode>,
);

