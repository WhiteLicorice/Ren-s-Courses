'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { TextDecoder, TextEncoder } = require('util');

const source = fs.readFileSync(
    path.join(__dirname, '../../../Offline/service-worker.template.js'), 'utf8');
const BUILD_ID = 'a'.repeat(64);
const OLD_BUILD_ID = 'b'.repeat(64);
const SCOPE = 'https://offline.test/';

class TestHeaders {
    constructor(headers = {}) {
        this.values = new Map(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
    }

    get(name) {
        return this.values.get(name.toLowerCase()) || null;
    }
}

class TestResponse {
    constructor(body = '', options = {}) {
        this.body = body && typeof body !== 'string' && typeof body.byteLength === 'number'
            ? new Uint8Array(body)
            : new TextEncoder().encode(String(body));
        this.status = options.status ?? 200;
        this.statusText = options.statusText || '';
        this.headers = options.headers instanceof TestHeaders
            ? options.headers
            : new TestHeaders(options.headers);
        this.type = options.type || 'basic';
        this.redirected = options.redirected === true;
    }

    get ok() {
        return this.status >= 200 && this.status < 300;
    }

    clone() {
        return new TestResponse(this.body, {
            status: this.status,
            statusText: this.statusText,
            headers: this.headers,
            type: this.type,
            redirected: this.redirected,
        });
    }

    async arrayBuffer() {
        return this.body.slice().buffer;
    }

    async text() {
        return new TextDecoder().decode(this.body);
    }

    async json() {
        return JSON.parse(await this.text());
    }
}

class TestRequest {
    constructor(url, options = {}) {
        this.url = new URL(url, SCOPE).href;
        this.method = options.method || 'GET';
        this.mode = options.mode || 'same-origin';
    }
}

const Request = TestRequest;
const Response = TestResponse;

async function cloneResponse(response) {
    return new Response(await response.arrayBuffer(), {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        type: response.type,
        redirected: response.redirected,
    });
}

class MemoryCache {
    constructor(name, fault) {
        this.name = name;
        this.fault = fault;
        this.entries = new Map();
        this.putAttempts = [];
    }

    key(request) {
        return new URL(request.url || request, SCOPE).href;
    }

    async match(request) {
        const response = this.entries.get(this.key(request));
        return response ? cloneResponse(response) : undefined;
    }

    async put(request, response) {
        const key = this.key(request);
        this.putAttempts.push({ key, response });
        if (this.fault?.put?.(this.name, key)) throw new Error(`cache put failed: ${key}`);
        this.entries.set(key, await cloneResponse(response));
    }

    async delete(request) {
        return this.entries.delete(this.key(request));
    }

    async keys() {
        return [...this.entries.keys()].map(url => new Request(url));
    }
}

class MemoryCaches {
    constructor(fault = {}) {
        this.fault = fault;
        this.caches = new Map();
        this.deleteAttempts = [];
    }

    async open(name) {
        if (!this.caches.has(name)) this.caches.set(name, new MemoryCache(name, this.fault));
        return this.caches.get(name);
    }

    async delete(name) {
        this.deleteAttempts.push(name);
        if (this.fault.delete?.(name)) throw new Error(`cache delete failed: ${name}`);
        return this.caches.delete(name);
    }

    async keys() {
        return [...this.caches.keys()];
    }
}

function responseFor(body, contentType = 'text/plain') {
    return new Response(body, { headers: { 'Content-Type': contentType } });
}

function contentHash(value) {
    return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function manifestFor(buildId = BUILD_ID, routes = ['./', 'articles/about'], assets = ['app.js', 'app.css'], options = {}) {
    const changed = options.changed || new Set();
    const salt = options.salt || 'stable';
    const hashes = {};
    for (const entry of [...routes, ...assets]) {
        const state = changed.has(entry) ? 'changed' : 'stable';
        hashes[entry] = contentHash(`${salt}:${state}:${entry}`);
    }
    return { schemaVersion: 2, buildId, routes, assets, hashes };
}

function urlFor(pathname) {
    return new URL(pathname, SCOPE).href;
}

function routeKeys(route) {
    const url = new URL(route, SCOPE);
    const keys = [url.href];
    if (!url.pathname.endsWith('/')) keys.push(`${url.href}/`);
    return keys;
}

async function seedCache(cache, manifest, entries = {}) {
    await cache.put(new Request(urlFor('offline-manifest.json')), responseFor(JSON.stringify(manifest), 'application/json'));
    for (const route of manifest.routes) {
        const body = entries[route] || `cached ${route}`;
        for (const key of routeKeys(route)) await cache.put(new Request(key), responseFor(body, 'text/html'));
    }
    for (const asset of manifest.assets) {
        if (entries[asset] === null) continue;
        await cache.put(new Request(urlFor(asset)), responseFor(entries[asset] || `cached ${asset}`));
    }
}

function createWorker({ manifest = manifestFor(), fetchFailures = new Set(), fault = {}, fetchImpl = null } = {}) {
    const caches = new MemoryCaches(fault);
    const listeners = new Map();
    const clients = [];
    const fetches = [];
    const self = {
        location: new URL(SCOPE),
        registration: { scope: SCOPE },
        clients: {
            matchAll: jest.fn(async () => clients),
            claim: jest.fn(() => Promise.resolve()),
        },
        skipWaiting: jest.fn(() => Promise.resolve()),
        addEventListener: jest.fn((type, listener) => listeners.set(type, listener)),
    };
    const context = {
        self,
        caches,
        fetch: jest.fn(async (request, init) => {
            if (fetchImpl) return fetchImpl(request, init);
            const url = new URL(request.url || request, SCOPE);
            fetches.push(url.pathname);
            if (fetchFailures.has(url.pathname)) throw new Error(`fetch failed: ${url.pathname}`);
            if (url.pathname === '/offline-manifest.json') {
                return responseFor(JSON.stringify(manifest), 'application/json');
            }
            if (manifest.routes.some(route => new URL(route, SCOPE).pathname === url.pathname)) {
                return responseFor(`network ${url.pathname}`, 'text/html');
            }
            return responseFor(`network ${url.pathname}`);
        }),
        Request: TestRequest,
        Response: TestResponse,
        URL,
        AbortController,
        Promise,
        setTimeout,
        clearTimeout,
        console,
    };
    vm.runInNewContext(source.replace(
        "const OFFLINE_BUILD_ID = '__OFFLINE_BUILD_ID__';",
        `const OFFLINE_BUILD_ID = '${BUILD_ID}';`), context);

    async function dispatch(type, data = {}) {
        const waits = [];
        const event = {
            ...data,
            waitUntil(promise) { waits.push(Promise.resolve(promise)); },
        };
        listeners.get(type)(event);
        return Promise.all(waits);
    }

    async function readMeta() {
        const cache = await caches.open('ren-courses-offline-meta');
        const response = await cache.match(new Request(urlFor('__offline-status.json')));
        return response ? response.json() : null;
    }

    return { caches, clients, fetches, self, listeners, dispatch, readMeta };
}

async function seedMeta(caches, meta) {
    const cache = await caches.open('ren-courses-offline-meta');
    await cache.put(new Request(urlFor('__offline-status.json')), responseFor(JSON.stringify(meta), 'application/json'));
}

function readyMeta(buildId = BUILD_ID, overrides = {}) {
    return {
        activeBuildId: buildId,
        state: 'ready',
        errorCode: null,
        detail: null,
        failedBuildId: null,
        ...overrides,
    };
}

async function snapshotEntries(caches, buildId) {
    const cache = await caches.open(`ren-courses-offline-${buildId}`);
    const entries = {};
    for (const request of await cache.keys()) {
        const response = await cache.match(request);
        entries[request.url] = [...new Uint8Array(await response.arrayBuffer())];
    }
    return entries;
}

async function cachedResponse(caches, buildId, pathname) {
    const cache = await caches.open(`ren-courses-offline-${buildId}`);
    return cache.match(new Request(urlFor(pathname)));
}

test('ready status requires a valid active snapshot and no stored failure', async () => {
    const worker = createWorker();
    const manifest = manifestFor();
    await seedCache(await worker.caches.open(`ren-courses-offline-${BUILD_ID}`), manifest);
    await seedMeta(worker.caches, readyMeta());
    const reply = { postMessage: jest.fn(), close: jest.fn() };

    await worker.dispatch('message', { data: { type: 'get-offline-status' }, ports: [reply] });
    expect(reply.postMessage).toHaveBeenCalledWith(expect.objectContaining({ state: 'ready' }));
    expect(reply.close).toHaveBeenCalled();

    await seedMeta(worker.caches, readyMeta(BUILD_ID, {
        state: 'error',
        errorCode: 'installation-failed',
        detail: 'saved failure',
        failedBuildId: BUILD_ID,
    }));
    const errorReply = { postMessage: jest.fn(), close: jest.fn() };
    await worker.dispatch('message', { data: { type: 'get-offline-status' }, ports: [errorReply] });
    expect(errorReply.postMessage).toHaveBeenCalledWith(expect.objectContaining({
        state: 'error',
        errorCode: 'installation-failed',
        detail: 'saved failure',
    }));
});

test('same-build reinstall does not modify a complete active snapshot', async () => {
    const worker = createWorker();
    const manifest = manifestFor();
    const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
    await seedCache(cache, manifest);
    await seedMeta(worker.caches, readyMeta());
    cache.putAttempts = [];
    worker.fetches.length = 0;

    await worker.dispatch('install');

    expect(worker.fetches).toEqual(['/offline-manifest.json']);
    expect(cache.putAttempts).toHaveLength(0);
    expect(worker.self.skipWaiting).toHaveBeenCalled();
});

test('same-build repair fetches all missing entries before writing only absent entries', async () => {
    const manifest = manifestFor(BUILD_ID, ['./', 'articles/about'], ['app.js', 'missing.css']);
    const worker = createWorker({ manifest });
    const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
    await cache.put(new Request(urlFor('offline-manifest.json')), responseFor(JSON.stringify(manifest), 'application/json'));
    for (const key of routeKeys('./')) await cache.put(new Request(key), responseFor('old root', 'text/html'));
    await cache.put(new Request(urlFor('app.js')), responseFor('old app'));
    await seedMeta(worker.caches, readyMeta());
    cache.putAttempts = [];
    worker.fetches.length = 0;

    await worker.dispatch('install');

    expect(worker.fetches).toEqual(expect.arrayContaining([
        '/offline-manifest.json', '/articles/about', '/missing.css',
    ]));
    expect(worker.fetches).not.toContain('/');
    expect(worker.fetches).not.toContain('/app.js');
    const writtenPaths = cache.putAttempts.map(attempt => new URL(attempt.key).pathname);
    expect(writtenPaths).toEqual(expect.arrayContaining([
        '/articles/about', '/articles/about/', '/missing.css',
    ]));
    expect(writtenPaths).not.toContain('/');
    expect(writtenPaths).not.toContain('/app.js');
    expect(await (await cache.match(new Request(urlFor('app.js')))).text()).toBe('old app');
});

test.each([
    ['manifest fetch failure', { fetchFailures: new Set(['/offline-manifest.json']) }],
    ['required resource failure', { fetchFailures: new Set(['/articles/about']) }],
    ['manifest cache write failure', { fault: { put: (name, key) => name.endsWith(BUILD_ID) && key.endsWith('/offline-manifest.json') } }],
    ['clean route cache write failure', { fault: { put: (name, key) => name.endsWith(BUILD_ID) && key.endsWith('/articles/about') } }],
    ['route alias cache write failure', { fault: { put: (name, key) => name.endsWith(BUILD_ID) && key.endsWith('/articles/about/') } }],
    ['asset cache write failure', { fault: { put: (name, key) => name.endsWith(BUILD_ID) && key.endsWith('/app.css') } }],
])('%s preserves the previous complete active snapshot and records both builds', async (_name, options) => {
    const manifest = manifestFor(BUILD_ID, ['./', 'articles/about'], ['app.js', 'app.css'], { salt: 'rebuilt' });
    const worker = createWorker({ manifest, ...options });
    const oldManifest = manifestFor(OLD_BUILD_ID);
    const oldCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(oldCache, oldManifest, { './': 'old root', 'articles/about': 'old article' });
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));
    const before = await snapshotEntries(worker.caches, OLD_BUILD_ID);

    await expect(worker.dispatch('install')).rejects.toThrow();

    expect(await snapshotEntries(worker.caches, OLD_BUILD_ID)).toEqual(before);
    expect(await worker.readMeta()).toEqual(expect.objectContaining({
        activeBuildId: OLD_BUILD_ID,
        state: 'error',
        errorCode: 'installation-failed',
        failedBuildId: BUILD_ID,
    }));
});

test('activation validation failure keeps the old active build and records the new failure', async () => {
    const worker = createWorker();
    const oldCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(oldCache, manifestFor(OLD_BUILD_ID));
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));
    await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);

    await expect(worker.dispatch('activate')).rejects.toThrow();

    expect(await worker.readMeta()).toEqual(expect.objectContaining({
        activeBuildId: OLD_BUILD_ID,
        state: 'error',
        errorCode: 'activation-failed',
        failedBuildId: BUILD_ID,
    }));
});

test('repair failure preserves existing bytes and leaves the error metadata actionable', async () => {
    const manifest = manifestFor(BUILD_ID, ['./', 'articles/about'], ['app.js', 'missing.css']);
    const worker = createWorker({ manifest, fetchFailures: new Set(['/missing.css']) });
    const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
    await cache.put(new Request(urlFor('offline-manifest.json')), responseFor(JSON.stringify(manifest), 'application/json'));
    for (const key of routeKeys('./')) await cache.put(new Request(key), responseFor('old root', 'text/html'));
    await cache.put(new Request(urlFor('app.js')), responseFor('old app'));
    await seedMeta(worker.caches, readyMeta(BUILD_ID, {
        state: 'error', errorCode: 'missing-resource', detail: 'Missing 2 resources', failedBuildId: BUILD_ID,
    }));
    const before = await snapshotEntries(worker.caches, BUILD_ID);
    const reply = { postMessage: jest.fn(), close: jest.fn() };

    await worker.dispatch('message', { data: { type: 'repair-offline-cache' }, ports: [reply] });

    expect(await snapshotEntries(worker.caches, BUILD_ID)).toEqual(before);
    expect(await worker.readMeta()).toEqual(expect.objectContaining({
        activeBuildId: BUILD_ID,
        state: 'error',
        errorCode: 'repair-failed',
        failedBuildId: BUILD_ID,
    }));
    expect(reply.close).toHaveBeenCalled();
});

test.each([
    ['invalid JSON', '{not-valid-json'],
    ['mismatched schemaVersion', JSON.stringify({ ...manifestFor(BUILD_ID), schemaVersion: 999 })],
    ['mismatched buildId', JSON.stringify(manifestFor(OLD_BUILD_ID))],
])('repair overwrites cached manifest with %s and restores ready status', async (_label, corruptManifestBody) => {
    const manifest = manifestFor(BUILD_ID, ['./', 'articles/about'], ['app.js', 'app.css']);
    const worker = createWorker({ manifest });
    const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
    await seedCache(cache, manifest);
    await cache.put(new Request(urlFor('offline-manifest.json')), responseFor(corruptManifestBody, 'application/json'));
    await seedMeta(worker.caches, readyMeta(BUILD_ID));

    const beforeReply = { postMessage: jest.fn(), close: jest.fn() };
    await worker.dispatch('message', { data: { type: 'get-offline-status' }, ports: [beforeReply] });
    expect(beforeReply.postMessage).toHaveBeenCalledWith(expect.objectContaining({
        state: 'error',
        errorCode: 'cache-invalid',
    }));

    const repairReply = { postMessage: jest.fn(), close: jest.fn() };
    await worker.dispatch('message', { data: { type: 'repair-offline-cache' }, ports: [repairReply] });

    expect(repairReply.postMessage).toHaveBeenCalledWith({
        type: 'offline-status',
        state: 'ready',
        buildId: BUILD_ID,
        errorCode: null,
        detail: null,
    });
    expect(repairReply.close).toHaveBeenCalled();

    const afterReply = { postMessage: jest.fn(), close: jest.fn() };
    await worker.dispatch('message', { data: { type: 'get-offline-status' }, ports: [afterReply] });
    expect(afterReply.postMessage).toHaveBeenCalledWith({
        type: 'offline-status',
        state: 'ready',
        buildId: BUILD_ID,
        errorCode: null,
        detail: null,
    });
    const storedManifest = await (await cache.match(new Request(urlFor('offline-manifest.json')))).json();
    expect(storedManifest).toEqual(manifest);
});

test('client-detected failures persist through the private worker message', async () => {
    const worker = createWorker();
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));
    const reply = { postMessage: jest.fn(), close: jest.fn() };

    await worker.dispatch('message', {
        data: {
            type: 'record-offline-error',
            errorCode: 'installation-timeout',
            detail: 'Installation timed out',
        },
        ports: [reply],
    });

    expect(await worker.readMeta()).toEqual({
        activeBuildId: OLD_BUILD_ID,
        state: 'error',
        errorCode: 'installation-timeout',
        detail: 'Installation timed out',
        failedBuildId: BUILD_ID,
    });
    expect(reply.close).toHaveBeenCalled();
});

test('unknown offline navigation returns 503 without changing the snapshot', async () => {
    const worker = createWorker({ fetchFailures: new Set(['/not-in-manifest']) });
    const manifest = manifestFor();
    const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
    await seedCache(cache, manifest);
    await seedMeta(worker.caches, readyMeta());
    const before = await snapshotEntries(worker.caches, BUILD_ID);
    const event = { request: new Request(urlFor('not-in-manifest'), { mode: 'navigate' }), respondWith: jest.fn() };

    const fetchListener = worker.listeners.get('fetch');
    fetchListener(event);
    const response = await event.respondWith.mock.calls[0][0];

    expect(response.status).toBe(503);
    expect(await snapshotEntries(worker.caches, BUILD_ID)).toEqual(before);
});

test('activation clears all error fields only after the current snapshot validates', async () => {
    const worker = createWorker();
    const manifest = manifestFor();
    await seedCache(await worker.caches.open(`ren-courses-offline-${BUILD_ID}`), manifest);
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID, {
        state: 'error', errorCode: 'installation-timeout', detail: 'late failure', failedBuildId: BUILD_ID,
    }));

    await worker.dispatch('activate');

    expect(await worker.readMeta()).toEqual(readyMeta());
});

test('a new build copies unchanged entries and fetches only the changed entries', async () => {
    const routes = ['./', 'articles/about', 'articles/changed'];
    const assets = ['app.js', 'app.css'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets, { changed: new Set(['articles/changed']) });
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest);
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));
    const previousEntries = await snapshotEntries(worker.caches, OLD_BUILD_ID);
    const previousWrites = previousCache.putAttempts.length;

    await worker.dispatch('install');

    expect(worker.fetches).toEqual(['/offline-manifest.json', '/articles/changed']);
    const entries = await snapshotEntries(worker.caches, BUILD_ID);
    expect(entries[urlFor('articles/about')]).toEqual(previousEntries[urlFor('articles/about')]);
    expect(entries[urlFor('articles/about/')]).toEqual(previousEntries[urlFor('articles/about/')]);
    expect(entries[urlFor('app.css')]).toEqual(previousEntries[urlFor('app.css')]);
    expect(new TextDecoder().decode(new Uint8Array(entries[urlFor('articles/changed')])))
        .toBe('network /articles/changed');
    expect(previousCache.putAttempts.length).toBe(previousWrites);
});

test('an entry that changed under the same URL is fetched, not copied', async () => {
    const routes = ['./'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets, { changed: new Set(['app.js']) });
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest, { 'app.js': 'old app bytes' });
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));

    await worker.dispatch('install');

    expect(worker.fetches).toEqual(['/offline-manifest.json', '/app.js']);
    const entries = await snapshotEntries(worker.caches, BUILD_ID);
    const text = new TextDecoder().decode(new Uint8Array(entries[urlFor('app.js')]));
    expect(text).toBe('network /app.js');
    expect(text).not.toBe('old app bytes');
});

test('a first visit with no previous snapshot installs the complete snapshot', async () => {
    const manifest = manifestFor();
    const worker = createWorker({ manifest });

    await worker.dispatch('install');

    expect(worker.fetches).toEqual(expect.arrayContaining([
        '/offline-manifest.json', '/', '/articles/about', '/app.js', '/app.css',
    ]));
    const entries = await snapshotEntries(worker.caches, BUILD_ID);
    for (const path of ['offline-manifest.json', 'articles/about', 'articles/about/', 'app.js', 'app.css']) {
        expect(entries[urlFor(path)]).toBeDefined();
    }
    expect(entries[urlFor('/')]).toBeDefined();
});

test('a schema-1 previous snapshot is handled and replaced with a complete snapshot', async () => {
    const routes = ['./', 'articles/about'];
    const assets = ['app.js'];
    const previousManifest = { schemaVersion: 1, buildId: OLD_BUILD_ID, routes, assets };
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest, { './': 'old root bytes' });
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));
    const previousEntries = await snapshotEntries(worker.caches, OLD_BUILD_ID);

    await worker.dispatch('install');

    expect(worker.fetches).toEqual(expect.arrayContaining([
        '/offline-manifest.json', '/', '/articles/about', '/app.js',
    ]));
    expect(await snapshotEntries(worker.caches, OLD_BUILD_ID)).toEqual(previousEntries);
    const entries = await snapshotEntries(worker.caches, BUILD_ID);
    expect(entries[urlFor('/')]).toBeDefined();
    expect(entries[urlFor('articles/about')]).toBeDefined();
    expect(entries[urlFor('app.js')]).toBeDefined();

    await worker.dispatch('activate');
    expect(await worker.caches.keys()).not.toContain(`ren-courses-offline-${OLD_BUILD_ID}`);
});

test('a manifest without per-entry hashes is rejected', async () => {
    const manifest = { schemaVersion: 2, buildId: BUILD_ID, routes: ['./'], assets: ['app.js'] };
    const worker = createWorker({ manifest });

    await expect(worker.dispatch('install')).rejects.toThrow(/hash/i);
    expect(await worker.readMeta()).toEqual(expect.objectContaining({
        activeBuildId: null,
        state: 'error',
        errorCode: 'installation-failed',
        failedBuildId: BUILD_ID,
    }));
});

test('an unchanged entry stored as HTTP 503 is fetched, not copied', async () => {
    const routes = ['./', 'articles/about'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest);
    await previousCache.put(new Request(urlFor('app.js')), new Response('cached error', {
        status: 503,
        headers: { 'Content-Type': 'text/plain' },
    }));
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));

    await worker.dispatch('install');
    await worker.dispatch('activate');

    expect(worker.fetches).toContain('/app.js');
    const response = await cachedResponse(worker.caches, BUILD_ID, 'app.js');
    expect(await response.text()).toBe('network /app.js');
    expect(await worker.readMeta()).toEqual(expect.objectContaining({
        activeBuildId: BUILD_ID,
        state: 'ready',
    }));
});

test('an unchanged route stored as text/plain is fetched, not copied', async () => {
    const routes = ['./', 'articles/about'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest);
    await previousCache.put(new Request(urlFor('articles/about')), new Response('cached text', {
        status: 200,
        headers: { 'Content-Type': 'text/plain' },
    }));
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));

    await worker.dispatch('install');

    expect(worker.fetches).toContain('/articles/about');
    const response = await cachedResponse(worker.caches, BUILD_ID, 'articles/about');
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(await response.text()).toBe('network /articles/about');
    const alias = await cachedResponse(worker.caches, BUILD_ID, 'articles/about/');
    expect(await alias.text()).toBe('network /articles/about');
});

test('an unchanged opaque response is fetched, not copied', async () => {
    const routes = ['./'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest);
    await previousCache.put(new Request(urlFor('app.js')), new Response('opaque bytes', {
        status: 200,
        type: 'opaque',
        headers: { 'Content-Type': 'text/plain' },
    }));
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));

    await worker.dispatch('install');

    expect(worker.fetches).toContain('/app.js');
    const response = await cachedResponse(worker.caches, BUILD_ID, 'app.js');
    expect(await response.text()).toBe('network /app.js');
});

test('a copied redirected HTML route is normalized before caching', async () => {
    const routes = ['./', 'articles/about'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest);
    await previousCache.put(new Request(urlFor('articles/about')), new Response('redirected html', {
        status: 200,
        redirected: true,
        headers: { 'Content-Type': 'text/html' },
    }));
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));

    await worker.dispatch('install');

    expect(worker.fetches).not.toContain('/articles/about');
    const response = await cachedResponse(worker.caches, BUILD_ID, 'articles/about');
    expect(response.redirected).toBe(false);
    expect(await response.text()).toBe('redirected html');
    const alias = await cachedResponse(worker.caches, BUILD_ID, 'articles/about/');
    expect(alias.redirected).toBe(false);
    expect(await alias.text()).toBe('redirected html');
});

test('a missing previous entry is fetched instead of copied', async () => {
    const routes = ['./'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest, { 'app.js': null });
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));

    await worker.dispatch('install');

    expect(worker.fetches).toContain('/app.js');
    const response = await cachedResponse(worker.caches, BUILD_ID, 'app.js');
    expect(await response.text()).toBe('network /app.js');
});

test('a previous snapshot with a partial hash map is not reused', async () => {
    const routes = ['./', 'articles/about'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    delete previousManifest.hashes['app.js'];
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest);
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));

    await worker.dispatch('install');

    expect(worker.fetches).toEqual(expect.arrayContaining([
        '/offline-manifest.json', '/', '/articles/about', '/app.js',
    ]));
    const response = await cachedResponse(worker.caches, BUILD_ID, 'app.js');
    expect(await response.text()).toBe('network /app.js');
});

test('a second install replaces a partial destination cache from an interrupted install', async () => {
    const routes = ['./', 'articles/about'];
    const assets = ['app.js'];
    const previousManifest = manifestFor(OLD_BUILD_ID, routes, assets);
    const manifest = manifestFor(BUILD_ID, routes, assets);
    const worker = createWorker({ manifest });
    const previousCache = await worker.caches.open(`ren-courses-offline-${OLD_BUILD_ID}`);
    await seedCache(previousCache, previousManifest);
    await seedMeta(worker.caches, readyMeta(OLD_BUILD_ID));
    const destination = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
    await destination.put(new Request(urlFor('app.js')), responseFor('partial bytes'));

    await worker.dispatch('install');

    const entries = await snapshotEntries(worker.caches, BUILD_ID);
    for (const path of ['offline-manifest.json', 'articles/about', 'articles/about/', 'app.js']) {
        expect(entries[urlFor(path)]).toBeDefined();
    }
    const response = await cachedResponse(worker.caches, BUILD_ID, 'app.js');
    expect(await response.text()).toBe('cached app.js');
});

test('offline navigation with query parameters hits cached route', async () => {
    const worker = createWorker({ fetchFailures: new Set(['/articles/about']) });
    const manifest = manifestFor();
    const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
    await seedCache(cache, manifest);
    await seedMeta(worker.caches, readyMeta());
    const event = {
        request: new Request(urlFor('articles/about?utm_source=newsletter&ref=123'), { mode: 'navigate' }),
        respondWith: jest.fn(),
    };

    const fetchListener = worker.listeners.get('fetch');
    fetchListener(event);
    const response = await event.respondWith.mock.calls[0][0];

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('cached articles/about');
});

test('navigation handles rejected fetch and cleans up fallback timer without unhandled rejections', async () => {
    const unhandled = [];
    const onUnhandled = reason => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);

    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
    try {
        const worker = createWorker({ fetchFailures: new Set(['/articles/about']) });
        const manifest = manifestFor();
        const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
        await seedCache(cache, manifest);
        await seedMeta(worker.caches, readyMeta());
        const event = {
            request: new Request(urlFor('articles/about'), { mode: 'navigate' }),
            respondWith: jest.fn(),
        };

        const fetchListener = worker.listeners.get('fetch');
        fetchListener(event);
        const response = await event.respondWith.mock.calls[0][0];

        // Allow microtasks to flush
        await new Promise(resolve => setTimeout(resolve, 10));

        expect(response.status).toBe(200);
        expect(await response.text()).toBe('cached articles/about');
        expect(clearTimeoutSpy).toHaveBeenCalled();
        expect(unhandled).toEqual([]);
    } finally {
        clearTimeoutSpy.mockRestore();
        process.off('unhandledRejection', onUnhandled);
    }
});

test('slow uncached navigation (>3s) is not aborted with synthetic 503', async () => {
    jest.useFakeTimers();
    try {
        let capturedSignal = null;
        const worker = createWorker({
            fetchImpl: (request, init) => new Promise((resolve, reject) => {
                capturedSignal = init?.signal || null;
                if (capturedSignal) {
                    capturedSignal.addEventListener('abort', () => {
                        reject(new Error('AbortError'));
                    });
                }
                setTimeout(() => {
                    resolve(responseFor('slow uncached html', 'text/html'));
                }, 5000);
            }),
        });
        const manifest = manifestFor();
        const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
        await seedCache(cache, manifest);
        await seedMeta(worker.caches, readyMeta());

        const event = {
            request: new Request(urlFor('uncached-slow-page'), { mode: 'navigate' }),
            respondWith: jest.fn(),
        };
        const fetchListener = worker.listeners.get('fetch');
        fetchListener(event);
        const responsePromise = event.respondWith.mock.calls[0][0];

        // Advance past the 3s NAVIGATION_FALLBACK_TIMEOUT
        await jest.advanceTimersByTimeAsync(3500);
        expect(capturedSignal?.aborted).toBe(false);

        // Advance to 5s when the slow network response arrives
        await jest.advanceTimersByTimeAsync(2000);
        const response = await responsePromise;

        expect(response.status).toBe(200);
        expect(await response.text()).toBe('slow uncached html');
        expect(capturedSignal?.aborted).toBe(false);
    } finally {
        jest.useRealTimers();
    }
});

test('slow cached navigation (>3s) falls back to cache and aborts network fetch', async () => {
    jest.useFakeTimers();
    try {
        let capturedSignal = null;
        const worker = createWorker({
            fetchImpl: (request, init) => new Promise((resolve, reject) => {
                capturedSignal = init?.signal || null;
                if (capturedSignal) {
                    capturedSignal.addEventListener('abort', () => {
                        reject(new Error('AbortError'));
                    });
                }
                setTimeout(() => {
                    resolve(responseFor('slow network html', 'text/html'));
                }, 5000);
            }),
        });
        const manifest = manifestFor();
        const cache = await worker.caches.open(`ren-courses-offline-${BUILD_ID}`);
        await seedCache(cache, manifest);
        await seedMeta(worker.caches, readyMeta());

        const event = {
            request: new Request(urlFor('articles/about'), { mode: 'navigate' }),
            respondWith: jest.fn(),
        };
        const fetchListener = worker.listeners.get('fetch');
        fetchListener(event);
        const responsePromise = event.respondWith.mock.calls[0][0];

        await jest.advanceTimersByTimeAsync(3100);
        const response = await responsePromise;

        expect(response.status).toBe(200);
        expect(await response.text()).toBe('cached articles/about');
        expect(capturedSignal?.aborted).toBe(true);
    } finally {
        jest.useRealTimers();
    }
});
