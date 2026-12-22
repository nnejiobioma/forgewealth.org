/**
 * Deploy website files directly to Hostinger public_html using the official Hostinger API
 */

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};
  content.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        env[trimmed.substring(0, idx).trim()] = trimmed.substring(idx + 1).trim();
      }
    }
  });
  return env;
}

const env = loadEnv();
// Token comes from .env locally, or from the environment in CI (GitHub Actions secret)
const TOKEN = env.HOSTINGER_API_TOKEN || process.env.HOSTINGER_API_TOKEN;
const USERNAME = 'u815431668';
const DOMAIN = 'forgewealth.org';

function apiRequest(method, endpoint, body = null) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const req = https.request({
      hostname: 'developers.hostinger.com',
      path: endpoint,
      method: method,
      headers: {
        'Authorization': `Bearer ${TOKEN}`,
        'Content-Type': 'application/json',
        ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {})
      }
    }, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { resolve(data); }
      });
    });
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

function uploadTusFile(uploadBaseUrl, authKey, restAuthKey, relativePath, localFilePath) {
  return new Promise((resolve, reject) => {
    const fileBytes = fs.readFileSync(localFilePath);
    const fileSize = fileBytes.length;
    const targetUrl = new URL(`${uploadBaseUrl}/${relativePath}?override=true`);
    const isHttps = targetUrl.protocol === 'https:';
    const client = isHttps ? https : http;

    // Step 1: Create TUS Upload (POST)
    const postOptions = {
      hostname: targetUrl.hostname,
      port: targetUrl.port || (isHttps ? 443 : 80),
      path: targetUrl.pathname + targetUrl.search,
      method: 'POST',
      headers: {
        'X-Auth': authKey,
        'X-Auth-Rest': restAuthKey,
        'Tus-Resumable': '1.0.0',
        'Upload-Length': fileSize.toString(),
        'Upload-Offset': '0'
      }
    };

    const postReq = client.request(postOptions, (postRes) => {
      if (postRes.statusCode !== 201 && postRes.statusCode !== 200 && postRes.statusCode !== 204) {
        return reject(new Error(`TUS POST failed with status ${postRes.statusCode}`));
      }

      // Step 2: Upload Data (PATCH)
      const patchOptions = {
        hostname: targetUrl.hostname,
        port: targetUrl.port || (isHttps ? 443 : 80),
        path: targetUrl.pathname + targetUrl.search,
        method: 'PATCH',
        headers: {
          'X-Auth': authKey,
          'X-Auth-Rest': restAuthKey,
          'Tus-Resumable': '1.0.0',
          'Content-Type': 'application/offset+octet-stream',
          'Upload-Offset': '0',
          'Content-Length': fileSize
        }
      };

      const patchReq = client.request(patchOptions, (patchRes) => {
        if (patchRes.statusCode === 204 || patchRes.statusCode === 200) {
          resolve(true);
        } else {
          reject(new Error(`TUS PATCH failed with status ${patchRes.statusCode}`));
        }
      });

      patchReq.on('error', reject);
      patchReq.write(fileBytes);
      patchReq.end();
    });

    postReq.on('error', reject);
    postReq.end();
  });
}

// Network errors (timeouts, refused connections) often have an empty message: fall back to their code
function describeError(err) {
  if (!err) return 'unknown error';
  if (err.message) return err.message;
  if (err.code) return err.code;
  if (Array.isArray(err.errors) && err.errors.length) {
    return err.errors.map((e) => e.code || e.message).filter(Boolean).join(', ') || 'network error';
  }
  return String(err);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Retry an upload a couple of times so a brief network hiccup doesn't fail the whole deploy
async function uploadWithRetry(creds, f, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await uploadTusFile(creds.url, creds.auth_key, creds.rest_auth_key, f.rel, f.local);
    } catch (err) {
      if (attempt >= attempts) throw err;
      process.stdout.write(`(retry ${attempt}: ${describeError(err)}) `);
      await sleep(2000 * attempt);
    }
  }
}

async function deploy() {
  if (!TOKEN) {
    throw new Error('HOSTINGER_API_TOKEN is not set. Add it to .env (local) or the repository secrets (GitHub Actions).');
  }

  console.log(`[1] Requesting file upload credentials for ${DOMAIN} (username: ${USERNAME})...`);
  const creds = await apiRequest('POST', '/api/hosting/v1/files/upload-urls', {
    username: USERNAME,
    domain: DOMAIN
  });

  if (!creds.url || !creds.auth_key) {
    throw new Error(`Failed to get credentials: ${JSON.stringify(creds)}`);
  }

  console.log(`[2] Credentials received. Uploading site files to public_html...`);

  // Only the Eleventy build output is published. Build first with `npm run build` (or use `npm run deploy`).
  const BUILD_DIR = path.join(__dirname, '_site');
  if (!fs.existsSync(path.join(BUILD_DIR, 'index.html'))) {
    throw new Error('No build found in _site/. Run `npm run build` first, or deploy with `npm run deploy`.');
  }

  // Recursively collect all built files, skipping hidden files
  function getFiles(dir, base = '') {
    let results = [];
    const list = fs.readdirSync(dir);
    for (const item of list) {
      const relPath = base ? `${base}/${item}` : item;
      if (item.startsWith('.')) continue;
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        results = results.concat(getFiles(fullPath, relPath));
      } else {
        results.push({ rel: relPath, local: fullPath });
      }
    }
    return results;
  }

  const filesToUpload = getFiles(BUILD_DIR);

  const NETWORK_CODES = new Set(['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'EAI_AGAIN']);
  const failed = [];
  let uploaded = 0;
  for (const f of filesToUpload) {
    // If nothing has uploaded and the first files all hit network errors, the upload server is
    // unreachable from here: stop now instead of timing out on every remaining file.
    if (uploaded === 0 && failed.length >= 3 && failed.every((x) => NETWORK_CODES.has(x.code))) {
      throw new Error(`Upload server unreachable (${failed.map((x) => x.code).join(', ')}); stopped after ${failed.length} files.`);
    }
    process.stdout.write(`Uploading ${f.rel}... `);
    try {
      await uploadWithRetry(creds, f);
      uploaded++;
      console.log('✓ Success');
    } catch (err) {
      console.log(`✗ Error: ${describeError(err)}`);
      failed.push({ rel: f.rel, code: err.code || '', text: describeError(err) });
    }
  }

  if (failed.length) {
    throw new Error(`${failed.length} of ${filesToUpload.length} files failed to upload: ${failed.map((x) => `${x.rel} (${x.text})`).join(', ')}`);
  }

  console.log(`\n🎉 Deployment Complete! ${filesToUpload.length} files uploaded to Hostinger for ${DOMAIN}`);
}

deploy().catch(err => {
  console.error('Deployment error:', describeError(err));
  // In GitHub Actions, also surface the error as an annotation on the run summary
  if (process.env.GITHUB_ACTIONS) {
    const msg = String(describeError(err)).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    // The workflow retries the upload; earlier attempts are warnings, only the last one is an error
    const attempt = Number(process.env.DEPLOY_ATTEMPT || 0);
    const final = !attempt || attempt >= Number(process.env.DEPLOY_ATTEMPTS || 1);
    console.log(`::${final ? 'error' : 'warning'} title=Deploy failed${attempt ? ` (attempt ${attempt})` : ''}::${msg}`);
  }
  process.exitCode = 1;
});
