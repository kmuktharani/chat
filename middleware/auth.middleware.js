const { verifyToken } = require("../utils/jwt");

function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = verifyToken(token);
        req.user = decoded;
        next();
    } catch (err) {
        console.log("JWT ERROR:", err.message);
        return res.status(401).json({ message: "Invalid or Expired Token" });
    }
}

function authorize(...roles) {
    return (req, res, next) => {
        const userRole = (req.user.role || '').toLowerCase().replace(/[_\s]+/g, '');
        if (!roles.some(r => r.toLowerCase().replace(/[_\s]+/g, '') === userRole)) {
            return res.status(403).json({ message: "Access denied" });
        }
        next();
    };
}

module.exports = { authenticate, authorize };