import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offlineApp } from './scripts/pwa.ts';
export default defineConfig(({mode}) => ({base:mode === 'native' ? './' : '/credit-card-utilisation-management-simulator/',plugins:[react(), ...(mode === 'native' ? [] : [offlineApp()])],build:{sourcemap:true},server:{proxy:{'/api':'http://localhost:4173'}}}));
