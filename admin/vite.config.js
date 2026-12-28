import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// antd-ის საკუთარი ხატულებიც (დახურვა, ისრები, კალენდარი…) lucide-ით იხატება
const antdIcon = /^\.\.\/components\/AntdIconLight$/
const lucideIcon = path.resolve(__dirname, './src/components/ui/AntdIcon.jsx')

export default defineConfig({
    plugins: [react()],
    server: {
        port: 3001,
        open: true
    },
    build: {
        outDir: 'build',
        sourcemap: true
    },
    resolve: {
        alias: [
            { find: '@', replacement: path.resolve(__dirname, './src') },
            { find: antdIcon, replacement: lucideIcon }
        ]
    },
    // იგივე „npm run dev“-ისთვის, სადაც antd-ს esbuild აწყობს
    optimizeDeps: {
        esbuildOptions: {
            jsx: 'automatic',
            plugins: [{
                name: 'antd-lucide-icons',
                setup: (build) => build.onResolve({ filter: antdIcon }, () => ({ path: lucideIcon }))
            }]
        }
    }
})