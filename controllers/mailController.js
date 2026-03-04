const { sentMails, drafts, notifications } = require("../data/mailData");
const { verifyToken } = require("../utils/jwt");

// Helper: get user role from token (if provided)
function getUserRole(req) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const decoded = verifyToken(token);
      return decoded.role || "manager";
    }
  } catch (err) {
    // ignore token errors
  }
  return "manager";
}

// Get sent mails (filtered by role)
const getSentMails = (req, res) => {
  const role = getUserRole(req);
  const filtered = sentMails.filter(m => m.senderRole === role);
  res.json(filtered);
};

// Get drafts (filtered by role)
const getDrafts = (req, res) => {
  const role = getUserRole(req);
  const filtered = drafts.filter(d => d.senderRole === role);
  res.json(filtered);
};

// Get notifications (filtered by role)
const getNotifications = (req, res) => {
  const role = getUserRole(req);
  const filtered = notifications.filter(n => n.forRole === role || n.forRole === "all");
  res.json(filtered);
};

// Send a new mail (add to sentMails with sender info)
const sendMail = (req, res) => {
  const { to, subject, message, senderId, senderRole } = req.body;

  if (!to || !subject || !message) {
    return res.status(400).json({ error: "All fields are required" });
  }

  const role = senderRole || getUserRole(req);

  const newMail = {
    id: sentMails.length + 1,
    to,
    subject,
    message,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    senderId: senderId || null,
    senderRole: role,
  };

  sentMails.push(newMail);
  res.status(201).json(newMail);
};

module.exports = { getSentMails, getDrafts, getNotifications, sendMail };
