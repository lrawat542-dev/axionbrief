import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import plugin from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SLIM_EDITION_PATH = path.resolve(__dirname, './public/data/edition-slim.json');

function escapeJsonForHtmlScript(jsonText: string): string {
    return jsonText
        .replace(/</g, '\\u003c')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

function embedSlimEditionPlugin(): Plugin {
    return {
        name: 'axionbrief-embed-slim-edition',
        transformIndexHtml(html) {
            let rawJson = '{"editionId":"","dateLabel":"","editionNumber":"","updatedAt":"","items":[]}';
            try {
                if (fs.existsSync(SLIM_EDITION_PATH)) {
                    const parsed = JSON.parse(fs.readFileSync(SLIM_EDITION_PATH, 'utf8'));
                    rawJson = JSON.stringify(parsed);
                }
            } catch {
                // Leave empty edition placeholder if slim JSON cannot be read.
            }
            const safeJson = escapeJsonForHtmlScript(rawJson);
            const dataTag = `    <script type="application/json" id="axionbrief-edition">${safeJson}</script>`;
            return html.replace('</body>', `${dataTag}\n  </body>`);
        },
    };
}

function precacheBuildPlugin(): Plugin {
    return {
        name: 'axionbrief-precache-sw',
        apply: 'build',
        closeBundle() {
            const distDir = path.resolve(__dirname, './dist');
            const assetsDir = path.join(distDir, 'assets');
            const swPath = path.join(distDir, 'sw.js');
            if (!fs.existsSync(assetsDir) || !fs.existsSync(swPath)) return;

            const assets = fs
                .readdirSync(assetsDir)
                .filter(
                    (name) =>
                        !name.startsWith('three-vendor') &&
                        !name.startsWith('ThreeBeatBanner'),
                )
                .sort()
                .map((name) => `./assets/${name}`);

            const version = crypto
                .createHash('sha256')
                .update(assets.join('\n'))
                .digest('hex')
                .slice(0, 8);

            const precacheList = ['./', './favicon.svg?v=2', ...assets];
            const rawSw = fs.readFileSync(swPath, 'utf8');
            const stampedSw = rawSw
                .replace("'axionbrief-v2'", `'axionbrief-${version}'`)
                .replace(
                    "['./', './favicon.svg?v=2']",
                    JSON.stringify(precacheList),
                );
            fs.writeFileSync(swPath, stampedSw, 'utf8');
        },
    };
}

// https://vitejs.dev/config/
export default defineConfig({
    base: './',
    plugins: [plugin(), tailwindcss(), embedSlimEditionPlugin(), precacheBuildPlugin()],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    server: {
        port: 63313,
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks(id: string) {
                    if (id.includes('node_modules/three/')) {
                        return 'three-vendor';
                    }
                },
            },
        },
    },
});
