const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function startServer(pluginDir, port) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: __dirname,
    env: { ...process.env, API_PORT: String(port), PLUGIN_DIR: pluginDir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (d) => (output += d));
  child.stderr.on('data', (d) => (output += d));

  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`);
      if (res.ok) return child;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  child.kill('SIGKILL');
  throw new Error(`plugin-manager did not start: ${output}`);
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  child.kill('SIGTERM');
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve();
    }, 2000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

test('install rejects path traversal names and creates no directory', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'pm-test-'));
  const pluginDir = path.join(base, 'plugins');
  await fs.mkdir(pluginDir);
  const port = await freePort();
  const child = await startServer(pluginDir, port);

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/plugins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '../../evil', source: 'x', type: 'platform' }),
    });
    assert.equal(res.status, 400);

    const escaped = path.resolve(pluginDir, '../../evil');
    await assert.rejects(fs.access(escaped));
  } finally {
    await stopServer(child);
    await fs.rm(base, { recursive: true, force: true });
  }
});

test('installs and uninstalls a valid plugin', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'pm-test-'));
  const pluginDir = path.join(base, 'plugins');
  await fs.mkdir(pluginDir);
  const port = await freePort();
  const child = await startServer(pluginDir, port);

  try {
    const install = await fetch(`http://127.0.0.1:${port}/api/v1/plugins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'my-plugin', source: 'local', type: 'platform' }),
    });
    assert.equal(install.status, 201);
    await fs.access(path.join(pluginDir, 'my-plugin', 'plugin.json'));

    const remove = await fetch(`http://127.0.0.1:${port}/api/v1/plugins/my-plugin`, {
      method: 'DELETE',
    });
    assert.equal(remove.status, 200);
    await assert.rejects(fs.access(path.join(pluginDir, 'my-plugin')));
  } finally {
    await stopServer(child);
    await fs.rm(base, { recursive: true, force: true });
  }
});
