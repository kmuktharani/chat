const SalaryStructure = require("../models/SalaryStructure");
const PayrollRun = require("../models/PayrollRun");
const PayrollRecord = require("../models/PayrollRecord");

exports.generatePayroll = async (req, res) => {
    try {
        const { month } = req.body;

        let run = await PayrollRun.findOne({ month });
        if (run) {
            return res.status(400).json({ message: "Payroll already exists" });
        }

        run = await PayrollRun.create({
            month,
            processedBy: req.user.id
        });

        const structures = await SalaryStructure.find({ isActive: true });

        if (!structures.length) {
            return res.status(400).json({ message: "No active salary structures found" });
        }

        const records = structures.map(s => {
            const gross = s.basic + s.hra + s.bonus;
            const net = gross - s.deductions;

            return {
                payrollRunId: run._id,
                employeeId: s.employeeId,
                breakdown: {
                    basic: s.basic,
                    hra: s.hra,
                    bonus: s.bonus,
                    deductions: s.deductions
                },
                grossSalary: gross,
                netSalary: net
            };
        });

        await PayrollRecord.insertMany(records);

        res.json({ message: "Payroll generated successfully" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.viewSalaries = async (req, res) => {
    try {
        const { month } = req.params;

        const run = await PayrollRun.findOne({ month });
        if (!run) return res.status(404).json({ message: "Payroll not found" });

        const records = await PayrollRecord.find({ payrollRunId: run._id })
            .populate("employeeId", "username email");

        res.json(records);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.modifySalary = async (req, res) => {
    try {
        const { recordId } = req.params;
        const { bonus, deductions } = req.body;

        const record = await PayrollRecord.findById(recordId);
        if (!record) return res.status(404).json({ message: "Record not found" });

        const run = await PayrollRun.findById(record.payrollRunId);
        if (run.status !== "DRAFT")
            return res.status(400).json({ message: "Cannot modify after approval" });

        if (bonus !== undefined) record.breakdown.bonus = bonus;
        if (deductions !== undefined) record.breakdown.deductions = deductions;

        record.grossSalary = record.breakdown.basic + record.breakdown.hra + record.breakdown.bonus;
        record.netSalary = record.grossSalary - record.breakdown.deductions;

        await record.save();

        res.json({ message: "Salary updated" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.approvePayroll = async (req, res) => {
    try {
        const { month } = req.params;

        const run = await PayrollRun.findOne({ month });
        if (!run) return res.status(404).json({ message: "Payroll not found" });

        run.status = "APPROVED";
        run.approvedBy = req.user.id;
        await run.save();

        await PayrollRecord.updateMany(
            { payrollRunId: run._id },
            { status: "APPROVED" }
        );

        res.json({ message: "Payroll approved" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.releasePayroll = async (req, res) => {
    try {
        const { month } = req.params;

        const run = await PayrollRun.findOne({ month });
        if (!run) return res.status(404).json({ message: "Payroll not found" });

        run.status = "RELEASED";
        run.releasedBy = req.user.id;
        await run.save();

        await PayrollRecord.updateMany(
            { payrollRunId: run._id },
            { 
                status: "PAID",
                paidDate: new Date()
            }
        );

        res.json({ message: "Salaries released" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.salaryHistory = async (req, res) => {
    try {
        const { username } = req.params;
        const User = require("../models/user");

        const employee = await User.findOne({ username: username.toUpperCase() });
        if (!employee) {
            return res.status(404).json({ message: "Employee not found" });
        }

        const records = await PayrollRecord.find({ employeeId: employee._id })
            .populate("payrollRunId", "month status")
            .sort({ createdAt: -1 });

        res.json(records);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.viewMySalary = async (req, res) => {
    try {
        const records = await PayrollRecord.find({ employeeId: req.user.id })
            .populate("payrollRunId", "month status")
            .sort({ createdAt: -1 })
            .limit(12);

        res.json(records);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.downloadPayslip = async (req, res) => {
    try {
        const PDFDocument = require("pdfkit");
        const { month } = req.params;

        const run = await PayrollRun.findOne({ month });
        if (!run) return res.status(404).json({ message: "Payroll not found" });

        const record = await PayrollRecord.findOne({
            payrollRunId: run._id,
            employeeId: req.user.id
        }).populate("employeeId", "username email firstName lastName");

        if (!record) return res.status(404).json({ message: "Payslip not found" });

        const doc = new PDFDocument({ margin: 50 });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=payslip-${month}.pdf`
        );

        doc.pipe(res);

        // Company Header
        doc.fontSize(18).text("LIFEBOX NEXTGEN PVT. LTD.", { align: "center" });
        doc.moveDown(0.5);
        doc.fontSize(12).text("Narasaraopet, Andhra Pradesh", { align: "center" });
        doc.moveDown(1.5);
        doc.text("------------------------------------------------------------", { align: "center" });
        doc.moveDown(0.5);

        doc.fontSize(16).text("PAYSLIP", { align: "center", underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12).text(`Month: ${month}`, { align: "center" });
        doc.moveDown(0.5);
        doc.text("------------------------------------------------------------", { align: "center" });
        doc.moveDown(1);

        // Employee Details
        doc.fontSize(12);
        doc.text(`Employee Name  : ${record.employeeId.firstName} ${record.employeeId.lastName}`);
        doc.text(`Username       : ${record.employeeId.username}`);
        doc.text(`Email          : ${record.employeeId.email}`);
        doc.text(`Status         : ${record.status}`);
        doc.text(`Paid Date      : ${record.paidDate ? record.paidDate.toDateString() : "Not Paid Yet"}`);
        doc.moveDown(1);
        doc.text("------------------------------------------------------------");
        doc.moveDown(0.5);

        // Earnings Section
        doc.fontSize(14).text("EARNINGS", { underline: true });
        doc.moveDown(0.5);
        doc.text("------------------------------------------------------------");
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Basic Salary                           Rs. ${record.breakdown.basic}`);
        doc.text(`HRA                                    Rs. ${record.breakdown.hra}`);
        doc.text(`Bonus                                  Rs. ${record.breakdown.bonus}`);
        doc.moveDown(0.5);
        doc.text("------------------------------------------------------------");
        doc.moveDown(0.5);

        doc.fontSize(14).text(`GROSS SALARY                           Rs. ${record.grossSalary}`, { underline: true });
        doc.moveDown(0.5);
        doc.text("------------------------------------------------------------");
        doc.moveDown(1);

        // Deductions Section
        doc.fontSize(14).text("DEDUCTIONS", { underline: true });
        doc.moveDown(0.5);
        doc.text("------------------------------------------------------------");
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Deductions                             Rs. ${record.breakdown.deductions}`);
        doc.moveDown(0.5);
        doc.text("------------------------------------------------------------");
        doc.moveDown(1);

        doc.fontSize(14).text(`NET SALARY                             Rs. ${record.netSalary}`, { underline: true });
        doc.moveDown(0.5);
        doc.text("------------------------------------------------------------");
        doc.moveDown(2);

        // Footer
        doc.fontSize(10).text("This is a system-generated payslip.", { align: "center" });
        doc.text("For queries contact: hr@lifeboxnextgen.com", { align: "center" });
        doc.text("------------------------------------------------------------", { align: "center" });

        doc.end();

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
