const employeeService = require('../services/employee.service');
const User = require('../models/user');

const createEmployee = async (req, res) => {
    try {
        const employee = await employeeService.createEmployee(req.body);
        res.status(201).json({ message: "Employee created successfully", employee });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllEmployees = async (req, res) => {
    try {
        const employees = await employeeService.getAllEmployees();
        res.status(200).json({ count: employees.length, employees });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const updateEmployee = async (req, res) => {
    try {
        const employee = await employeeService.updateEmployee(req.params.id, req.body);
        res.status(200).json({ message: "Employee updated successfully", employee });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const deleteEmployee = async (req, res) => {
    try {
        await employeeService.deleteEmployee(req.params.id);
        res.status(200).json({ message: "Employee deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const SENSITIVE_FIELDS = ['salary', 'bankDetails', 'address'];

function stripSensitive(employee) {
    const obj = employee.toObject ? employee.toObject() : { ...employee };
    SENSITIVE_FIELDS.forEach(f => delete obj[f]);
    return obj;
}

// GET /api/employee/directory
const getDirectory = async (req, res) => {
    try {
        const { name, team, role } = req.query;
        const viewerRole = req.user.role;
        const filter = { isDeleted: false };

        if (name) {
            filter.$or = [
                { firstName: { $regex: name, $options: 'i' } },
                { lastName: { $regex: name, $options: 'i' } },
                { username: { $regex: name, $options: 'i' } }
            ];
        }
        if (team) filter.team = { $regex: team, $options: 'i' };
        if (role) filter.role = role.toLowerCase();

        const privileged = ['admin', 'hr', 'manager'];
        const isPrivileged = privileged.includes(viewerRole);
        const projection = isPrivileged
            ? '-password'
            : '-password -salary -bankDetails.bankName -bankDetails.ifscCode -address';

        const employees = await User.find(filter).select(projection).lean();

        return res.status(200).json({ count: employees.length, employees });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

// GET /api/employee/directory/:id
const getDirectoryById = async (req, res) => {
    try {
        const { id } = req.params;
        const viewerRole = req.user.role;
        const viewerId = req.user.id || req.user._id;

        const employee = await User.findOne({ _id: id, isDeleted: false }).lean();
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        const privileged = ['admin', 'hr', 'manager'];
        const isPrivileged = privileged.includes(viewerRole);
        const isSelf = String(employee._id) === String(viewerId);

        if (isPrivileged || isSelf) {
            const { password, ...safeEmployee } = employee;
            return res.status(200).json({ employee: safeEmployee });
        }
        return res.status(200).json({ employee: stripSensitive(employee) });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createEmployee,
    getAllEmployees,
    updateEmployee,
    deleteEmployee,
    getDirectory,
    getDirectoryById,
};