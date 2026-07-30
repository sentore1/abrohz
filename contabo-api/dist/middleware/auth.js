"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireApiKey = void 0;
// Simple API key authentication
// 4DNA passes this key in X-API-Key header
// Set API_SECRET_KEY in .env
const API_SECRET_KEY = process.env.API_SECRET_KEY || '';
function requireApiKey(req, res, next) {
    // Skip auth in development if no key is set
    if (!API_SECRET_KEY || process.env.NODE_ENV === 'development') {
        next();
        return;
    }
    const key = req.headers['x-api-key'];
    if (!key || key !== API_SECRET_KEY) {
        res.status(401).json({ error: 'Invalid or missing API key' });
        return;
    }
    next();
}
exports.requireApiKey = requireApiKey;
//# sourceMappingURL=auth.js.map