const client = require('prom-client');
const pool = require('./database');

const register = new client.Registry();
register.setDefaultLabels({ app: 'lms-backend' });

// Node.js process metrics: CPU, memory, event-loop lag, GC, etc.
client.collectDefaultMetrics({ register });

const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
  registers: [register],
});

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

const loginAttemptsTotal = new client.Counter({
  name: 'lms_login_attempts_total',
  help: 'Login attempts by result',
  labelNames: ['result'], // success | failure
  registers: [register],
});

const examSubmissionsTotal = new client.Counter({
  name: 'lms_exam_submissions_total',
  help: 'Exam submissions by result',
  labelNames: ['result'], // passed | failed
  registers: [register],
});

const examViolationsTotal = new client.Counter({
  name: 'lms_exam_violations_total',
  help: 'Exam security violations reported with submissions (tab switches, copy attempts, ...)',
  registers: [register],
});

// PostgreSQL connection pool state, read at scrape time
new client.Gauge({
  name: 'lms_db_pool_connections',
  help: 'PostgreSQL pool connections by state',
  labelNames: ['state'],
  registers: [register],
  collect() {
    this.set({ state: 'total' }, pool.totalCount);
    this.set({ state: 'idle' }, pool.idleCount);
    this.set({ state: 'waiting' }, pool.waitingCount);
  },
});

// Use the route pattern (e.g. /api/courses/:id), not the raw URL,
// so each course ID does not create a new time series.
function routeLabel(req) {
  if (req.route && req.route.path) return `${req.baseUrl}${req.route.path}`;
  return 'unmatched';
}

function metricsMiddleware(req, res, next) {
  if (req.path === '/metrics') return next();
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    const labels = { method: req.method, route: routeLabel(req), status_code: res.statusCode };
    end(labels);
    httpRequestsTotal.inc(labels);
  });
  next();
}

async function metricsHandler(req, res) {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
}

module.exports = {
  register,
  metricsMiddleware,
  metricsHandler,
  loginAttemptsTotal,
  examSubmissionsTotal,
  examViolationsTotal,
};
