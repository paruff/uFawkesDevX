const test = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const execFileAsync = promisify(execFile);

// server.js reads env vars (PIPELINE_WEBHOOK_URL, SPECS_DIR) at module load
// time, so each test that needs a specific value sets it before requiring
// a fresh copy of the module.
function freshServerModule(env) {
  for (const [key, value] of Object.entries(env)) {
    process.env[key] = value;
  }
  delete require.cache[require.resolve('./server.js')];
  return require('./server.js');
}

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

async function jsonRequest(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
}

test('triggerPipelineWebhook sends a Woodpecker create-pipeline request and does not throw on success', async () => {
  const calls = [];
  const originalFetch = global.fetch;
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, status: 200 };
  };

  try {
    const { triggerPipelineWebhook } = freshServerModule({
      PIPELINE_WEBHOOK_URL: 'http://pipe.example/api/repos/7/pipelines',
      PIPELINE_WEBHOOK_TOKEN: 'tok',
      PIPELINE_BRANCH: 'release',
    });

    await triggerPipelineWebhook('my-workload', 'spec-updated', { version: 3 });

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'http://pipe.example/api/repos/7/pipelines');
    assert.equal(calls[0].options.method, 'POST');
    assert.equal(calls[0].options.headers.Authorization, 'Bearer tok');
    const body = JSON.parse(calls[0].options.body);
    assert.equal(body.branch, 'release');
    assert.equal(body.variables.SCORE_WORKLOAD, 'my-workload');
    assert.equal(body.variables.SCORE_ACTION, 'spec-updated');
    assert.deepEqual(JSON.parse(body.variables.SCORE_METADATA), { version: 3 });
    assert.ok(Object.values(body.variables).every((v) => typeof v === 'string'));
  } finally {
    global.fetch = originalFetch;
  }
});

test('triggerPipelineWebhook does not throw when the target is unreachable', async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => {
    throw new Error('ECONNREFUSED');
  };

  try {
    const { triggerPipelineWebhook } = freshServerModule({
      PIPELINE_WEBHOOK_URL: 'http://unreachable.example/webhooks/trigger',
    });

    await assert.doesNotReject(() => triggerPipelineWebhook('wl', 'spec-updated', {}));
  } finally {
    global.fetch = originalFetch;
  }
});

test('triggerPipelineWebhook is a no-op when PIPELINE_WEBHOOK_URL is unset', async () => {
  let fetchCalled = false;
  const originalFetch = global.fetch;
  global.fetch = async () => {
    fetchCalled = true;
    return { ok: true, status: 200 };
  };

  try {
    const { triggerPipelineWebhook } = freshServerModule({ PIPELINE_WEBHOOK_URL: '' });
    await triggerPipelineWebhook('wl', 'spec-updated', {});
    assert.equal(fetchCalled, false);
  } finally {
    global.fetch = originalFetch;
  }
});

test('generateComposeFromSpec runs score-compose and returns the generated manifest', async (t) => {
  try {
    await execFileAsync('score-compose', ['--version']);
  } catch {
    t.skip('score-compose CLI not installed on this machine');
    return;
  }

  const specsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'score-specs-'));
  const specPath = path.join(specsDir, 'demo.yaml');
  await fs.writeFile(
    specPath,
    [
      'apiVersion: score.dev/v1b1',
      'metadata:',
      '  name: demo',
      'containers:',
      '  main:',
      '    image: nginx:latest',
      '',
    ].join('\n')
  );

  const { generateComposeFromSpec } = freshServerModule({ SPECS_DIR: specsDir });

  const { outputPath, compose } = await generateComposeFromSpec('demo', specPath);

  assert.ok(await fs.access(outputPath).then(() => true, () => false));
  assert.match(compose, /nginx:latest/);
});

test('SQLite store: upsert bumps version, JSON columns round-trip as objects, RETURNING works', async () => {
  const { initDatabase, query } = freshServerModule({ DATABASE_PATH: ':memory:' });
  await initDatabase();

  const upsert = `INSERT INTO score_specs (name, spec, status) VALUES (?, ?, 'validated')
    ON CONFLICT (name) DO UPDATE SET spec = excluded.spec, version = score_specs.version + 1,
    updated_at = CURRENT_TIMESTAMP, status = 'validated' RETURNING *`;
  const first = query(upsert, ['web', JSON.stringify({ a: 1 })]).rows[0];
  const second = query(upsert, ['web', JSON.stringify({ a: 2 })]).rows[0];
  assert.equal(first.version, 1);
  assert.equal(second.version, 2);
  assert.deepEqual(second.spec, { a: 2 });

  const run = query(
    `INSERT INTO pipeline_runs (workload, action, status, metadata) VALUES (?, ?, 'running', ?) RETURNING *`,
    ['web', 'deploy', JSON.stringify({ k: 'v' })]
  ).rows[0];
  assert.deepEqual(run.metadata, { k: 'v' });

  const deleted = query('DELETE FROM score_specs WHERE name = ? RETURNING *', ['web']).rows;
  assert.equal(deleted.length, 1);
  assert.equal(query('SELECT * FROM score_specs WHERE name = ?', ['web']).rows.length, 0);
});

test('loadPlugins ignores symlinked plugins that resolve outside the plugins directory', async () => {
  const pluginsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'score-plugins-'));
  const externalTarget = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'score-external-')), 'outside.js');
  const goodPath = path.join(pluginsDir, 'good.js');
  const symlinkPath = path.join(pluginsDir, 'outside.js');

  await fs.writeFile(externalTarget, 'module.exports = { name: "outside", validateSpec: () => ({ valid: true }) };');
  await fs.writeFile(goodPath, 'module.exports = { name: "good", validateSpec: () => ({ valid: true }) };');
  await fs.symlink(externalTarget, symlinkPath);

  const { plugins, loadPlugins } = freshServerModule({ PLUGINS_DIR: pluginsDir });
  await loadPlugins();

  assert.ok(plugins.has('good'));
  assert.equal(plugins.has('outside'), false);
});

test('triggerPipelineWebhook warns and does not throw on a non-2xx answer, and sends no auth header without a token', async () => {
  const calls = [];
  const warnings = [];
  const originalFetch = global.fetch;
  const originalWarn = console.warn;
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: false, status: 401 };
  };
  console.warn = (...args) => warnings.push(args.join(' '));

  try {
    const { triggerPipelineWebhook } = freshServerModule({
      PIPELINE_WEBHOOK_URL: 'http://pipe.example/api/repos/7/pipelines',
      PIPELINE_WEBHOOK_TOKEN: '',
    });

    await assert.doesNotReject(() => triggerPipelineWebhook('wl', 'spec-updated', {}));

    assert.equal(calls[0].options.headers.Authorization, undefined);
    assert.ok(warnings.some((w) => w.includes('PIPELINE_WEBHOOK_TOKEN not set')));
    assert.ok(warnings.some((w) => w.includes('status 401')));
  } finally {
    global.fetch = originalFetch;
    console.warn = originalWarn;
  }
});

test('redactSecrets masks secret-like metadata keys recursively', () => {
  const { redactSecrets } = freshServerModule({});
  const redacted = redactSecrets({
    version: 3,
    api_token: 'abc',
    nested: { password: 'x', keep: true },
    list: [{ secret: 'y', key: 'z' }],
  });
  assert.equal(redacted.version, 3);
  assert.equal(redacted.api_token, '[REDACTED]');
  assert.equal(redacted.nested.password, '[REDACTED]');
  assert.equal(redacted.nested.keep, true);
  assert.equal(redacted.list[0].secret, '[REDACTED]');
  assert.equal(redacted.list[0].key, '[REDACTED]');
});

test('failed spec file write leaves no database row or file', async (t) => {
  if (process.getuid && process.getuid() === 0) {
    t.skip('root ignores directory write permissions');
    return;
  }
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'score-test-'));
  const specsDir = path.join(base, 'specs');
  const pluginsDir = path.join(base, 'plugins');
  await fs.mkdir(specsDir);
  await fs.mkdir(pluginsDir);
  await fs.chmod(specsDir, 0o500);

  const { apiApp, initDatabase } = freshServerModule({
    DATABASE_PATH: path.join(base, 'score.db'),
    SPECS_DIR: specsDir,
    PLUGINS_DIR: pluginsDir,
    PIPELINE_WEBHOOK_URL: '',
  });
  await initDatabase();
  const { server, url } = await listen(apiApp);

  try {
    const spec = {
      apiVersion: 'score.dev/v1b1',
      metadata: { name: 'demo' },
      containers: { demo: { image: 'nginx:latest' } },
    };
    const create = await jsonRequest(`${url}/api/v1/specs`, {
      method: 'POST',
      body: JSON.stringify(spec),
    });
    assert.equal(create.status, 500);

    const list = await jsonRequest(`${url}/api/v1/specs`);
    assert.deepEqual(list.body.specs, []);
    await assert.rejects(fs.access(path.join(specsDir, 'demo.yaml')));
  } finally {
    await close(server);
    await fs.chmod(specsDir, 0o700);
    await fs.rm(base, { recursive: true, force: true });
  }
});

test('accepts a scaffolder-shaped spec with no plugins, then deletes row and file', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'score-test-'));
  const specsDir = path.join(base, 'specs');
  const pluginsDir = path.join(base, 'plugins');
  await fs.mkdir(specsDir);
  await fs.mkdir(pluginsDir);

  const { apiApp, initDatabase, loadPlugins } = freshServerModule({
    DATABASE_PATH: path.join(base, 'score.db'),
    SPECS_DIR: specsDir,
    PLUGINS_DIR: pluginsDir,
    PIPELINE_WEBHOOK_URL: '',
  });
  await initDatabase();
  await loadPlugins();
  const { server, url } = await listen(apiApp);

  try {
    const spec = {
      apiVersion: 'score.dev/v1b1',
      metadata: { name: 'demo' },
      containers: { demo: { image: 'nginx:latest' } },
    };
    const create = await jsonRequest(`${url}/api/v1/specs`, {
      method: 'POST',
      body: JSON.stringify(spec),
    });
    assert.equal(create.status, 201);
    await fs.access(path.join(specsDir, 'demo.yaml'));

    const remove = await jsonRequest(`${url}/api/v1/specs/demo`, { method: 'DELETE' });
    assert.equal(remove.status, 200);
    await assert.rejects(fs.access(path.join(specsDir, 'demo.yaml')));
    const list = await jsonRequest(`${url}/api/v1/specs`);
    assert.deepEqual(list.body.specs, []);
    assert.match(list.headers.get('ratelimit-policy'), /^300;/);

    const badSpec = {
      apiVersion: 'score.dev/v1b1',
      metadata: { name: '../evil' },
      containers: { evil: { image: 'nginx:latest' } },
    };
    const badCreate = await jsonRequest(`${url}/api/v1/specs`, {
      method: 'POST',
      body: JSON.stringify(badSpec),
    });
    assert.equal(badCreate.status, 400);
    const badDelete = await jsonRequest(`${url}/api/v1/specs/..%2Fevil`, { method: 'DELETE' });
    assert.equal(badDelete.status, 400);
  } finally {
    await close(server);
    await fs.rm(base, { recursive: true, force: true });
  }
});

test('pipeline status is set by the authenticated callback, not a timer', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'score-test-'));
  const specsDir = path.join(base, 'specs');
  const pluginsDir = path.join(base, 'plugins');
  await fs.mkdir(specsDir);
  await fs.mkdir(pluginsDir);

  const { apiApp, webhookApp, initDatabase } = freshServerModule({
    DATABASE_PATH: path.join(base, 'score.db'),
    SPECS_DIR: specsDir,
    PLUGINS_DIR: pluginsDir,
    PIPELINE_WEBHOOK_URL: '',
    PIPELINE_CALLBACK_TOKEN: 'cb-token',
  });
  await initDatabase();
  const api = await listen(apiApp);
  const webhook = await listen(webhookApp);

  try {
    const trigger = await jsonRequest(`${webhook.url}/webhooks/pipeline/trigger`, {
      method: 'POST',
      body: JSON.stringify({ workload: 'demo', action: 'deploy', metadata: { version: 1 } }),
    });
    assert.equal(trigger.status, 202);
    assert.equal(trigger.body.pipelineRun.status, 'running');
    const id = trigger.body.pipelineRun.id;

    const noAuth = await jsonRequest(`${webhook.url}/webhooks/pipeline/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(noAuth.status, 401);

    const wrongAuth = await jsonRequest(`${webhook.url}/webhooks/pipeline/${id}/status`, {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong' },
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(wrongAuth.status, 401);

    const update = await jsonRequest(`${webhook.url}/webhooks/pipeline/${id}/status`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cb-token' },
      body: JSON.stringify({ status: 'completed' }),
    });
    assert.equal(update.status, 200);
    assert.equal(update.body.pipelineRun.status, 'completed');
    assert.ok(update.body.pipelineRun.completed_at);

    const runs = await jsonRequest(`${api.url}/api/v1/pipelines/demo`);
    assert.equal(runs.body.pipelines[0].status, 'completed');
  } finally {
    await close(api.server);
    await close(webhook.server);
    await fs.rm(base, { recursive: true, force: true });
  }
});

test('generic webhook log omits the payload', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'score-test-'));
  const pluginsDir = path.join(base, 'plugins');
  await fs.mkdir(pluginsDir);

  const { webhookApp, initDatabase } = freshServerModule({
    DATABASE_PATH: path.join(base, 'score.db'),
    SPECS_DIR: path.join(base, 'specs'),
    PLUGINS_DIR: pluginsDir,
    PIPELINE_WEBHOOK_URL: '',
  });
  await initDatabase();
  const webhook = await listen(webhookApp);
  const logs = [];
  const originalLog = console.log;
  console.log = (...args) => logs.push(args.join(' '));

  try {
    const res = await jsonRequest(`${webhook.url}/webhooks/github/push`, {
      method: 'POST',
      body: JSON.stringify({ api_token: 'super-secret-value' }), // # pragma: allowlist secret
    });
    assert.equal(res.status, 200);
    assert.ok(logs.some((line) => line.includes('Webhook received: github/push')));
    assert.ok(logs.every((line) => !line.includes('super-secret-value')));
  } finally {
    console.log = originalLog;
    await close(webhook.server);
    await fs.rm(base, { recursive: true, force: true });
  }
});
