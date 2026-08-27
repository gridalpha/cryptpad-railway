// CryptPad server configuration for Railway.
//
// config.js is `require`d by lib/load-config.js, so it is an ordinary Node
// module and can read the container environment directly. Every value below has
// a working default, which is what lets this deploy as a one-click template: a
// deployer sets nothing and gets a correct instance.
//
// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';

var env = process.env;

var str = function (key, fallback) {
    var v = env[key];
    return (typeof (v) === 'string' && v.trim()) ? v.trim() : fallback;
};

var num = function (key, fallback) {
    var v = parseInt(str(key, ''), 10);
    return (!isNaN(v) && v > 0) ? v : fallback;
};

var list = function (key) {
    return str(key, '').split(',').map(function (s) {
        return s.trim();
    }).filter(Boolean);
};

// Accept either a bare host ("foo.up.railway.app") or a full URL, and return a
// canonical origin. Railway's RAILWAY_PUBLIC_DOMAIN carries the host only, and a
// reference to a service that has no domain yet renders as the empty string —
// both of those must degrade to "unset" rather than to a malformed origin, which
// CryptPad refuses to boot on.
var origin = function (raw) {
    if (!raw) { return; }
    var s = String(raw).trim();
    if (!/^https?:\/\//i.test(s)) { s = 'https://' + s; }
    try {
        var u = new URL(s);
        if (!u.hostname || u.hostname === ':') { return; }
        return u.origin;
    } catch (e) {
        return;
    }
};

var mainOrigin = origin(str('CPAD_MAIN_DOMAIN', '')) || 'http://localhost:3000';
var safeOrigin = origin(str('CPAD_SANDBOX_DOMAIN', ''));

// The sandbox is only a sandbox when it is a genuinely different origin. If the
// two match, drop it: CryptPad then falls back to its NO_SANDBOX mode and says
// so loudly, which beats pretending the isolation is in place.
if (safeOrigin === mainOrigin) { safeOrigin = undefined; }

var httpPort = num('PORT', 3000);
var websocketPort = num('CPAD_WEBSOCKET_PORT', 3003);
if (websocketPort === httpPort) { websocketPort = httpPort + 1; }

// One Railway volume stands in for the five separate bind mounts upstream's
// docker-compose.yml uses. Every path CryptPad writes to is configurable, so
// they all move under a single mount point.
var DATA = str('CPAD_DATA_DIR', '/cryptpad/persistent');

var config = {
    httpUnsafeOrigin: mainOrigin,
    httpSafeOrigin: safeOrigin,

    // '::' is dual-stack in Node (it never sets IPV6_V6ONLY), so one socket
    // answers both Railway's IPv4 health-check prober and the IPv6-only private
    // network the sandbox proxy reaches this container over. CryptPad's own
    // internal websocket proxy special-cases this value.
    httpAddress: '::',
    httpPort: httpPort,
    websocketPort: websocketPort,

    // CryptPad forks maxWorkers HTTP workers *and* maxWorkers database workers,
    // and with this unset it sizes both from OS.cpus(). Railway hosts report 48
    // cores against an 8 GB quota, so the default would fork ~96 Node processes
    // and OOM the container before it ever served a request.
    maxWorkers: num('CPAD_MAX_WORKERS', 2),

    adminKeys: list('CPAD_ADMIN_KEYS'),
    adminEmail: str('CPAD_ADMIN_EMAIL', undefined),

    // Storage
    filePath: DATA + '/datastore/',
    archivePath: DATA + '/data/archive',
    pinPath: DATA + '/data/pins',
    taskPath: DATA + '/data/tasks',
    blockPath: DATA + '/block',
    blobPath: DATA + '/blob',
    blobStagingPath: DATA + '/data/blobstage',
    decreePath: DATA + '/data/decrees',
    logPath: DATA + '/data/logs',

    // Logging
    logToStdout: true,
    logLevel: str('CPAD_LOG_LEVEL', 'info'),
    logFeedback: false,
    verbose: false,

    // Quotas and retention
    maxUploadSize: num('CPAD_MAX_UPLOAD_MB', 20) * 1024 * 1024,
    defaultStorageLimit: num('CPAD_DEFAULT_STORAGE_MB', 50) * 1024 * 1024,
    inactiveTime: num('CPAD_INACTIVE_DAYS', 90),
    archiveRetentionTime: num('CPAD_ARCHIVE_RETENTION_DAYS', 15),

    installMethod: str('CPAD_INSTALL_METHOD', 'railway'),
};

// Optional values that must stay *absent* rather than present-and-falsy:
// accountRetentionTime deletes the data of accounts that have not logged in for
// N days, and premiumUploadSize is meaningless below maxUploadSize.
var accountRetention = num('CPAD_ACCOUNT_RETENTION_DAYS', 0);
if (accountRetention) { config.accountRetentionTime = accountRetention; }

var premiumUpload = num('CPAD_PREMIUM_UPLOAD_MB', 0);
if (premiumUpload) { config.premiumUploadSize = premiumUpload * 1024 * 1024; }

module.exports = config;
