const express = require('express');
const bodyParser = require('body-parser');
const morgan = require('morgan');
const { DatabaseSync } = require('node:sqlite');
const Ajv = require('ajv');
const YAML = require('yaml');
const fs = require('fs').promises;
const path = require('path');
const { rateLimit } = require('express-rate-limit');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

// Initialize Express apps for API and Webhooks
const apiApp = express();
const webhookApp = express();

// Middleware
apiApp.use(bodyParser.json());
apiApp.use(morgan('combined'));

webhookApp.use(bodyParser.json());
webhookApp.use(morgan('combined'));

// Defense in depth for direct loopback access; the gateway also rate-limits.
const rateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
apiApp.use(rateLimiter);
webhookApp.use(rateLimiter);

// Configuration
const API_PORT = process.env.API_PORT || 8081;
const WEBHOOK_PORT = process.env.WEBHOOK_PORT || 8082;
const SPECS_DIR = process.env.SPECS_DIR || '/app/specs';
const PLUGINS_DIR = process.env.PLUGINS_DIR || '/app/plugins';
// The pipeline trigger is uFawkesPipe's pipeline-trigger contract
// (docs/pipeline-trigger-contract.md there): a Woodpecker "create pipeline" call.
// PIPELINE_WEBHOOK_URL is the full .../api/repos/{repo-id}/pipelines URL.
const PIPELINE_WEBHOOK_URL = process.env.PIPELINE_WEBHOOK_URL || '';
const pipelineAuth = process.env.PIPELINE_WEBHOOK_TOKEN; // optional; unset sends no Authorization header
const PIPELINE_BRANCH = process.env.PIPELINE_BRANCH || 'main';
// Bearer token for POST /webhooks/pipeline/:id/status (unset disables callback).
const PIPELINE_CALLBACK_TOKEN = process.env.PIPELINE_CALLBACK_TOKEN || ''; // # pragma: allowlist secret

// Database: a SQLite file on a volume (single writer, file-copy backups).
// Opened in initDatabase() so requiring this module has no side effects.
const DATABASE_PATH = process.env.DATABASE_PATH || '/data/score.db';
const JSON_COLUMNS = ['spec', 'metadata'];
let db;

async function isPathWithinDir(targetPath, baseDir) {
  const [resolvedTarget, resolvedBase] = await Promise.all([
    fs.realpath(targetPath).catch(() => path.resolve(targetPath)),
    fs.realpath(baseDir).catch(() => path.resolve(baseDir)),
  ]);
  const relative = path.relative(resolvedBase, resolvedTarget);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

const SENSITIVE_KEY = /token|secret|password|key/i;

// Replaces values of secret-looking keys before metadata is stored or sent.
function redactSecrets(value) {
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, entry] of Object.entries(value)) {
      out[key] = SENSITIVE_KEY.test(key) ? '[REDACTED]' : redactSecrets(entry);
    }
    return out;
  }
  return value;
}

// Minimal pg-shaped helper: returns { rows } and parses the JSON TEXT columns
// that Postgres used to return as objects (JSONB).
function query(sql, params = []) {
  const stmt = db.prepare(sql);
  if (!/^\s*select|\breturning\b/i.test(sql)) {
    stmt.run(...params);
    return { rows: [] };
  }
  const rows = stmt.all(...params).map((row) => {
    for (const col of JSON_COLUMNS) {
      if (typeof row[col] === 'string') row[col] = JSON.parse(row[col]);
    }
    return row;
  });
  return { rows };
}

// JSON Schema validator for Score specs
// @ts-ignore - AJV types not installed in pre-commit env
const ajv = new Ajv();
const scoreSchemaV1 = {
  type: 'object',
  required: ['apiVersion', 'metadata', 'containers'],
  properties: {
    apiVersion: { type: 'string', pattern: '^score\\.dev/v1b1$' },
    metadata: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', pattern: '^[a-z0-9-]+$' },
      },
    },
    containers: {
      type: 'object',
      minProperties: 1,
    },
    service: {
      type: 'object',
      properties: {
        ports: { type: 'object' },
      },
    },
    resources: { type: 'object' },
  },
};

const validateScore = ajv.compile(scoreSchemaV1);

// Plugin system
const plugins = new Map();

async function loadPlugins() {
  try {
    const files = await fs.readdir(PLUGINS_DIR);
    for (const file of files) {
      if (file.endsWith('.js')) {
        // Validate filename to prevent path traversal
        if (!/^[a-zA-Z0-9_-]+\.js$/.test(file)) {
          console.warn(`Skipping plugin with invalid filename: ${file}`);
          continue;
        }

        const pluginPath = path.join(PLUGINS_DIR, file);

        // Ensure the resolved path is still within PLUGINS_DIR, even when the
        // path is reached through a symlinked parent or a nested path.
        const resolvedPath = path.resolve(pluginPath);
        const resolvedPluginDir = path.resolve(PLUGINS_DIR);
        if (!(await isPathWithinDir(resolvedPath, resolvedPluginDir))) {
          console.warn(`Skipping plugin outside plugins directory: ${file}`);
          continue;
        }

        try {
          const plugin = require(pluginPath);
          if (plugin.name && typeof plugin.name === 'string') {
            plugins.set(plugin.name, plugin);
            console.log(`Loaded plugin: ${plugin.name}`);
          } else {
            console.warn(`Plugin ${file} missing required 'name' property`);
          }
        } catch (error) {
          console.error(`Failed to load plugin ${file}:`, error.message);
        }
      }
    }
  } catch (error) {
    console.log('No plugins to load:', error.message);
  }
}

// Initialize database
async function initDatabase() {
  db = new DatabaseSync(DATABASE_PATH);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec(`
    CREATE TABLE IF NOT EXISTS score_specs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      spec TEXT NOT NULL,
      version INTEGER DEFAULT 1,
      status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS pipeline_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workload TEXT NOT NULL,
      action TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      metadata TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT
    );
  `);
  console.log('Database initialized');
}

// score-compose integration (DX-003)

// Serializes compose generation per workload in this single-process service.
const composeLocks = new Map();

async function withComposeLock(name, fn) {
  const previous = composeLocks.get(name) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => current);
  composeLocks.set(name, tail);
  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (composeLocks.get(name) === tail) composeLocks.delete(name);
  }
}

// Generates a docker-compose manifest from a Score spec via the score-compose
// CLI. Runs in an isolated per-workload directory since `score-compose init`
// writes state (.score-compose/) into its cwd.
async function generateComposeFromSpec(name, specPath) {
  // Re-validate name here too: this function must be safe to call with any
  // string, not just from the already-validated POST /api/v1/specs path.
  if (!/^[a-z0-9-]+$/.test(name)) {
    throw new Error('Invalid workload name');
  }

  return withComposeLock(name, async () => {
    const compoundProjectsDir = path.resolve(SPECS_DIR, '.compose-projects');
    const projectDir = path.resolve(compoundProjectsDir, name);
    if (!projectDir.startsWith(compoundProjectsDir + path.sep)) {
      throw new Error('Resolved project directory escapes .compose-projects');
    }
    await fs.mkdir(projectDir, { recursive: true });

    const scoreComposeStateDir = path.join(projectDir, '.score-compose');
    const alreadyInitialized = await fs
      .access(scoreComposeStateDir)
      .then(() => true)
      .catch(() => false);

    if (!alreadyInitialized) {
      await execFileAsync('score-compose', ['init', '--no-sample', '-p', name], {
        cwd: projectDir,
      });
    }

    const outputPath = path.join(projectDir, 'compose.yaml');
    await execFileAsync('score-compose', ['generate', specPath, '-o', outputPath], {
      cwd: projectDir,
    });

    return { outputPath, compose: await fs.readFile(outputPath, 'utf8') };
  });
}

// Notifies uFawkesPipe that a workload's spec changed, so it can pick up a
// new pipeline run. Never throws — a failed/unreachable webhook must not
// block spec creation (AC2: non-blocking, log-and-continue).
async function triggerPipelineWebhook(workload, action, metadata) {
  if (!PIPELINE_WEBHOOK_URL) {
    console.warn('PIPELINE_WEBHOOK_URL not configured; skipping pipeline webhook trigger');
    return;
  }

  if (!pipelineAuth) {
    console.warn('PIPELINE_WEBHOOK_TOKEN not set; Woodpecker will reject the pipeline trigger with 401');
  }

  try {
    const response = await fetch(PIPELINE_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(pipelineAuth ? { Authorization: `Bearer ${pipelineAuth}` } : {}),
      },
      // Woodpecker takes string variables only; the pipeline reads them as env vars.
      body: JSON.stringify({
        branch: PIPELINE_BRANCH,
        variables: {
          SCORE_WORKLOAD: String(workload),
          SCORE_ACTION: String(action),
          SCORE_METADATA: JSON.stringify(redactSecrets(metadata ?? {})),
          SCORE_TIMESTAMP: new Date().toISOString(),
        },
      }),
    });
    if (!response.ok) {
      console.warn(`Pipeline webhook responded with status ${response.status}`);
    }
  } catch (error) {
    console.warn('Pipeline webhook unreachable:', error.message);
  }
}

// REST API Routes

// Health check
apiApp.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'score-api' });
});

// List all Score specs
apiApp.get('/api/v1/specs', async (req, res) => {
  try {
    const result = await query(
      'SELECT id, name, version, status, created_at, updated_at FROM score_specs ORDER BY created_at DESC, id DESC'
    );
    res.json({ specs: result.rows });
  } catch (error) {
    console.error('Error listing specs:', error);
    res.status(500).json({ error: 'Failed to list specs' });
  }
});

// Get a specific Score spec
apiApp.get('/api/v1/specs/:name', async (req, res) => {
  try {
    const { name } = req.params;
    const result = await query(
      'SELECT * FROM score_specs WHERE name = ?',
      [name]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Spec not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error getting spec:', error);
    res.status(500).json({ error: 'Failed to get spec' });
  }
});

// Create or update a Score spec
apiApp.post('/api/v1/specs', async (req, res) => {
  try {
    const spec = req.body;

    // Validate the Score spec
    const valid = validateScore(spec);
    if (!valid) {
      return res.status(400).json({
        error: 'Invalid Score specification',
        details: validateScore.errors,
      });
    }

    const name = /** @type {any} */ (spec).metadata.name;

    // Validate name to prevent path traversal
    if (!/^[a-z0-9-]+$/.test(name)) {
      return res.status(400).json({
        error: 'Invalid workload name. Use only lowercase letters, numbers, and hyphens.',
      });
    }

    // Run validation plugins
    for (const [pluginName, plugin] of plugins) {
      if (plugin.validateSpec) {
        const validationResult = await plugin.validateSpec(spec);
        if (!validationResult.valid) {
          return res.status(400).json({
            error: `Plugin ${pluginName} validation failed`,
            details: validationResult.errors,
          });
        }
      }
    }

    // Write the spec file before the database row: a failed write must not
    // leave a row pointing at a missing file.
    const specsRoot = path.resolve(SPECS_DIR);
    const specPath = path.resolve(specsRoot, `${name}.yaml`);
    if (!specPath.startsWith(specsRoot + path.sep)) {
      return res.status(400).json({
        error: 'Invalid workload name. Use only lowercase letters, numbers, and hyphens.',
      });
    }
    const specYaml = YAML.stringify(spec);
    let previousSpec = null;
    try {
      previousSpec = await fs.readFile(specPath, 'utf8');
    } catch {
      // new spec
    }
    await fs.writeFile(specPath, specYaml);

    let result;
    try {
      result = await query(
        `INSERT INTO score_specs (name, spec, status)
         VALUES (?, ?, 'validated')
         ON CONFLICT (name)
         DO UPDATE SET spec = excluded.spec, version = score_specs.version + 1, updated_at = CURRENT_TIMESTAMP, status = 'validated'
         RETURNING *`,
        [name, JSON.stringify(spec)]
      );
    } catch (error) {
      if (previousSpec !== null) {
        await fs.writeFile(specPath, previousSpec).catch(() => {});
      } else {
        await fs.unlink(specPath).catch(() => {});
      }
      throw error;
    }

    // Generate docker-compose manifest via score-compose (best-effort: a
    // missing/failing CLI must not block spec creation, which already
    // succeeded above).
    let composeGenerated = false;
    try {
      await generateComposeFromSpec(name, specPath);
      composeGenerated = true;
    } catch (error) {
      console.error(`score-compose generate failed for ${name}:`, error.message);
    }

    // Notify uFawkesPipe (fire-and-forget; never blocks the response)
    triggerPipelineWebhook(name, 'spec-updated', { version: result.rows[0].version });

    res.status(201).json({ ...result.rows[0], composeGenerated });
  } catch (error) {
    console.error('Error creating spec:', error);
    res.status(500).json({ error: 'Failed to create spec' });
  }
});

// Delete a Score spec
apiApp.delete('/api/v1/specs/:name', async (req, res) => {
  try {
    const { name } = req.params;
    if (!/^[a-z0-9-]+$/.test(name)) {
      return res.status(400).json({
        error: 'Invalid workload name. Use only lowercase letters, numbers, and hyphens.',
      });
    }

    const existing = await query('SELECT * FROM score_specs WHERE name = ?', [name]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Spec not found' });
    }

    // Remove the file first, then the row; restore the file if the row delete fails.
    const specsRoot = path.resolve(SPECS_DIR);
    const specPath = path.resolve(specsRoot, `${name}.yaml`);
    if (!specPath.startsWith(specsRoot + path.sep)) {
      return res.status(400).json({
        error: 'Invalid workload name. Use only lowercase letters, numbers, and hyphens.',
      });
    }
    let fileContent = null;
    try {
      fileContent = await fs.readFile(specPath, 'utf8');
      await fs.unlink(specPath);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    let result;
    try {
      result = await query(
        'DELETE FROM score_specs WHERE name = ? RETURNING *',
        [name]
      );
    } catch (error) {
      if (fileContent !== null) {
        await fs.writeFile(specPath, fileContent).catch(() => {});
      }
      throw error;
    }

    if (result.rows.length === 0) {
      if (fileContent !== null) {
        await fs.writeFile(specPath, fileContent).catch(() => {});
      }
      return res.status(404).json({ error: 'Spec not found' });
    }

    res.json({ message: 'Spec deleted', spec: result.rows[0] });
  } catch (error) {
    console.error('Error deleting spec:', error);
    res.status(500).json({ error: 'Failed to delete spec' });
  }
});

// List pipeline runs
apiApp.get('/api/v1/pipelines', async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM pipeline_runs ORDER BY created_at DESC, id DESC LIMIT 100'
    );
    res.json({ pipelines: result.rows });
  } catch (error) {
    console.error('Error listing pipelines:', error);
    res.status(500).json({ error: 'Failed to list pipelines' });
  }
});

// Get pipeline run by workload
apiApp.get('/api/v1/pipelines/:workload', async (req, res) => {
  try {
    const { workload } = req.params;
    const result = await query(
      'SELECT * FROM pipeline_runs WHERE workload = ? ORDER BY created_at DESC, id DESC',
      [workload]
    );
    res.json({ pipelines: result.rows });
  } catch (error) {
    console.error('Error getting pipeline runs:', error);
    res.status(500).json({ error: 'Failed to get pipeline runs' });
  }
});

// Webhook Routes

// Health check
webhookApp.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'score-webhooks' });
});

// Trigger pipeline webhook
webhookApp.post('/webhooks/pipeline/trigger', async (req, res) => {
  try {
    const { workload, action, metadata } = req.body;

    if (!workload || !action) {
      return res.status(400).json({ error: 'workload and action are required' });
    }

    const safeMetadata = redactSecrets(metadata || {});

    // Create pipeline run
    const result = await query(
      `INSERT INTO pipeline_runs (workload, action, status, metadata)
       VALUES (?, ?, 'running', ?)
       RETURNING *`,
      [workload, action, JSON.stringify(safeMetadata)]
    );

    const pipelineRun = result.rows[0];

    // Trigger plugins
    for (const [pluginName, plugin] of plugins) {
      if (plugin.onPipelineTrigger) {
        try {
          await plugin.onPipelineTrigger(workload, action, safeMetadata);
        } catch (error) {
          console.error(`Plugin ${pluginName} trigger failed:`, error);
        }
      }
    }

    res.status(202).json({
      message: 'Pipeline triggered',
      pipelineRun,
    });
  } catch (error) {
    console.error('Error triggering pipeline:', error);
    res.status(500).json({ error: 'Failed to trigger pipeline' });
  }
});

// Pipeline status callback (called by the pipeline runner when a run finishes)
webhookApp.post('/webhooks/pipeline/:id/status', async (req, res) => {
  if (!PIPELINE_CALLBACK_TOKEN) {
    return res.status(503).json({ error: 'Pipeline callback token not configured' });
  }

  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${PIPELINE_CALLBACK_TOKEN}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid pipeline run id' });
  }

  const { status } = req.body || {};
  if (!['running', 'completed', 'failed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    const result = await query(
      `UPDATE pipeline_runs
       SET status = ?,
           completed_at = CASE WHEN ? IN ('completed', 'failed') THEN CURRENT_TIMESTAMP ELSE completed_at END
       WHERE id = ?
       RETURNING *`,
      [status, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pipeline run not found' });
    }

    res.json({ message: 'Pipeline status updated', pipelineRun: result.rows[0] });
  } catch (error) {
    console.error('Error updating pipeline status:', error);
    res.status(500).json({ error: 'Failed to update pipeline status' });
  }
});

// Generic webhook endpoint for integrations
webhookApp.post('/webhooks/:integration/:event', async (req, res) => {
  try {
    const { integration, event } = req.params;
    const payload = req.body;

    console.log(`Webhook received: ${integration}/${event}`);

    // Trigger integration plugins
    for (const [pluginName, plugin] of plugins) {
      if (plugin.onWebhook) {
        try {
          await plugin.onWebhook(integration, event, payload);
        } catch (error) {
          console.error(`Plugin ${pluginName} webhook failed:`, error);
        }
      }
    }

    res.json({ message: 'Webhook received', integration, event });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// Plugin management routes
apiApp.get('/api/v1/plugins', (req, res) => {
  const pluginList = Array.from(plugins.values()).map(p => ({
    name: p.name,
    version: p.version,
    description: p.description,
  }));
  res.json({ plugins: pluginList });
});

// Extension point: Custom routes can be added by plugins
apiApp.get('/api/v1/extensions', (req, res) => {
  res.json({
    message: 'Extension points available',
    endpoints: [
      '/api/v1/specs - Score specification management',
      '/api/v1/pipelines - Pipeline run management',
      '/api/v1/plugins - Plugin information',
      '/webhooks/pipeline/trigger - Pipeline trigger webhook',
      '/webhooks/:integration/:event - Generic webhook endpoint',
    ],
  });
});

// Start servers
async function start() {
  try {
    await initDatabase();
    await loadPlugins();

    apiApp.listen(API_PORT, () => {
      console.log(`Score API server listening on port ${API_PORT}`);
    });

    webhookApp.listen(WEBHOOK_PORT, () => {
      console.log(`Score Webhook server listening on port ${WEBHOOK_PORT}`);
    });
  } catch (error) {
    console.error('Failed to start services:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

module.exports = {
  apiApp,
  webhookApp,
  generateComposeFromSpec,
  triggerPipelineWebhook,
  redactSecrets,
  initDatabase,
  query,
  loadPlugins,
  isPathWithinDir,
  plugins,
};
