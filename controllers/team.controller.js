const Team = require('../models/Team');
const User = require('../models/user');

exports.createTeam = async (req, res) => {
    try {
        const { name, description, teamLead, members } = req.body;
        
        const leadUser = await User.findOne({ username: teamLead.toUpperCase() });
        if (!leadUser) return res.status(404).json({ message: `Team lead ${teamLead} not found` });
        
        const memberUsers = await User.find({ username: { $in: members.map(m => m.toUpperCase()) } });
        if (memberUsers.length !== members.length) {
            return res.status(404).json({ message: 'One or more members not found' });
        }
        
        const managerUser = await User.findById(req.user.id);
        
        const team = await Team.create({
            name,
            description,
            teamLead: leadUser.username,
            members: memberUsers.map(m => m.username),
            manager: managerUser.username
        });
        
        await User.updateMany(
            { _id: { $in: [...memberUsers.map(m => m._id), leadUser._id] } },
            { team: team._id }
        );
        
        res.status(201).json(team);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.getTeams = async (req, res) => {
    try {
        const teams = await Team.find({ isActive: true });
        res.json(teams);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getMyTeam = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        const role = req.user.role.toLowerCase();
        let query = { isActive: true };

        if (role === 'manager') {
            query.manager = user.username;
        } else if (role === 'team_lead') {
            query.teamLead = user.username;
        } else {
            query.members = user.username;
        }

        const teams = await Team.find(query);
        res.json(teams);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getTeamById = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: 'Team not found' });

        const user = await User.findById(req.user.id);
        const role = req.user.role.toLowerCase();
        const canAccess = role === 'admin' || role === 'hr' || 
                         team.manager === user.username ||
                         team.teamLead === user.username ||
                         team.members.includes(user.username);

        if (!canAccess) return res.status(403).json({ message: 'Access denied' });

        res.json(team);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateTeam = async (req, res) => {
    try {
        const { name, description, teamLead, members } = req.body;
        const team = await Team.findById(req.params.id);
        
        if (!team) return res.status(404).json({ message: 'Team not found' });
        
        const managerUser = await User.findById(req.user.id);
        if (team.manager !== managerUser.username) {
            return res.status(403).json({ message: 'Only team manager can update' });
        }

        const oldMembers = await User.find({ username: { $in: [...team.members, team.teamLead] } });
        await User.updateMany({ _id: { $in: oldMembers.map(m => m._id) } }, { $unset: { team: 1 } });

        if (teamLead) {
            const leadUser = await User.findOne({ username: teamLead.toUpperCase() });
            if (!leadUser) return res.status(404).json({ message: `Team lead ${teamLead} not found` });
            team.teamLead = leadUser.username;
        }

        if (members) {
            const memberUsers = await User.find({ username: { $in: members.map(m => m.toUpperCase()) } });
            if (memberUsers.length !== members.length) {
                return res.status(404).json({ message: 'One or more members not found' });
            }
            team.members = memberUsers.map(m => m.username);
        }

        if (name) team.name = name;
        if (description) team.description = description;
        
        await team.save();
        
        const newMembers = await User.find({ username: { $in: [...team.members, team.teamLead] } });
        await User.updateMany({ _id: { $in: newMembers.map(m => m._id) } }, { team: team._id });
        
        res.json(team);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

exports.deleteTeam = async (req, res) => {
    try {
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: 'Team not found' });
        
        const managerUser = await User.findById(req.user.id);
        if (team.manager !== managerUser.username) {
            return res.status(403).json({ message: 'Only team manager can delete' });
        }

        const members = await User.find({ username: { $in: [...team.members, team.teamLead] } });
        await User.updateMany({ _id: { $in: members.map(m => m._id) } }, { $unset: { team: 1 } });
        await Team.findByIdAndDelete(req.params.id);
        
        res.json({ 
            message: 'Team deleted successfully',
            deletedTeam: team
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};