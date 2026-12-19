import { spawn } from 'node:child_process';
import waitOn from 'wait-on';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

const viteProc = spawn(npmCmd, ['run', 'dev:renderer'], {
  stdio: 'inherit',
  shell: isWin,
});

await waitOn({ resources: ['http://localhost:5173'], timeout: 30000 });

const electronProc = spawn(npxCmd, ['electron', '.'], {
  stdio: 'inherit',
  shell: isWin,
  env: {
    ...process.env,
    VITE_DEV_SERVER_URL: 'http://localhost:5173',
  },
});

electronProc.on('close', (code) => {
  viteProc.kill();
  process.exit(code ?? 0);
});

process.on('SIGINT', () => {
  electronProc.kill();
  viteProc.kill();
  process.exit(0);
});
