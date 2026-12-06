import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const env = { ...process.env, VITE_BASE_PATH: '/proctora/' };

execSync('npx tsc --noEmit && npx vite build', { stdio: 'inherit', env, cwd: root });

const distDir = path.join(root, 'dist');
fs.copyFileSync(path.join(distDir, 'index.html'), path.join(distDir, '404.html'));
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');
console.log('GitHub Pages build ready in dist/ with 404.html SPA fallback and .nojekyll');
