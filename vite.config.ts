import {crx} from '@crxjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import manifest from './manifest.config'

// https://vite.dev/config/
export default defineConfig(({mode}) => {
    const isPopupPreview = mode === 'popup-preview'
    const port = isPopupPreview ? 5174 : 5173

    return {
        plugins: [react(), tailwindcss(), !isPopupPreview && crx({manifest})],
        server: {
            host: 'localhost',
            port,
            strictPort: true,
            cors: isPopupPreview ? undefined : {
                origin: [/^chrome-extension:\/\/[a-z]{32}$/],
            },
            hmr: {
                host: 'localhost',
                port,
            },
        },
    }
})
