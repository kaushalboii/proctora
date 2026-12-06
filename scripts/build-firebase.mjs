import { execSync } from 'node:child_process';

const env = { ...process.env, VITE_BASE_PATH: '/' };
execSync('npx tsc --noEmit && npx vite build', { stdio: 'inherit', env, cwd: process.cwd() });
console.log('Firebase Hosting build ready in dist/');
