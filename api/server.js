// Vercel serverless entry: every /api/* and /auth/* request is routed here (see vercel.json).
// Locally nothing changes: `python dev_server.py` still runs server/server.js as a normal server.
module.exports = require('../server/server.js').vercel;
