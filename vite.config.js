import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
export default defineConfig({
    plugins: [react()],
    define: {
        global: 'globalThis'
    },
    optimizeDeps: {
        esbuildOptions: {
            define: {
                global: 'globalThis'
            }
        }
    },
    resolve: {
        alias: {
            '@app': resolve(__dirname, 'src/app'),
            '@features': resolve(__dirname, 'src/features'),
            '@shared': resolve(__dirname, 'src/shared'),
            '@routes': resolve(__dirname, 'src/routes'),
            '@pages': resolve(__dirname, 'src/pages'),
            '@layouts': resolve(__dirname, 'src/layouts')
        }
    }
});
