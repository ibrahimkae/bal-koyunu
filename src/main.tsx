import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// GameEngine imperative bir requestAnimationFrame döngüsü kullandığı için
// StrictMode'un geliştirmede effect'i iki kez başlatması çift ses/tüketim
// üretiyordu. Tek ve deterministik oyun oturumu başlatıyoruz.
createRoot(document.getElementById('root')!).render(<App />);
