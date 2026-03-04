const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const teamController = require('../controllers/team.controller');

// PUBLIC - No Authentication Required
// GET    /api/teams              - Get all teams (public)
router.get('/', teamController.getTeams);

// GET    /api/teams/myteam       - Get user's team(s) based on role
router.get('/myteam', authenticate, teamController.getMyTeam);
// MANAGER ONLY - Full CRUD Operations
// POST   /api/teams              - Create team
router.post('/', authenticate, authorize('manager'), teamController.createTeam);
// PUT    /api/teams/:id          - Update team
router.put('/:id', authenticate, authorize('manager'), teamController.updateTeam);
// DELETE /api/teams/:id          - Delete team
router.delete('/:id', authenticate, authorize('manager'), teamController.deleteTeam);

// ALL AUTHENTICATED - Read Single Team
// GET    /api/teams/:id          - Get team details (access controlled)
router.get('/:id', authenticate, teamController.getTeamById);
module.exports = router;