import {defineConfig} from 'vitest/config';
import {devtools} from '@tanstack/devtools-vite'
import viteReact from '@vitejs/plugin-react'

import {tanstackRouter} from '@tanstack/router-plugin/vite'
import {fileURLToPath, URL} from 'node:url'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        devtools(),
        tanstackRouter({
            target: 'react',
            autoCodeSplitting: true,
            routesDirectory: './src/app/routes',
            generatedRouteTree: './src/app/entrypoint/routeTree.gen.ts'
        }),
        viteReact()
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/shared/testing/setup.ts'],
        pool: 'vmThreads',
        maxWorkers: 5,
        // The first test of a file includes the warm-up, which can take more than the default 5 s on a busy CI runner.
        testTimeout: 15_000,
        server: {
            deps: {
                inline: ['@mui/material', 'react-transition-group'],
            },
        },
    },
})
