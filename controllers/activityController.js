const ActivityLog = require("../models/ActivityLog");

exports.trackActivity = async (req, res) => {
    try {
        const {
            employee_id,
            app_name,
            window_title,
            start_time,
            end_time,
            duration_seconds
        } = req.body;
        console.log(req.body);

        if (!employee_id || !app_name || !window_title) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields",
            });
        }

        const start = new Date(start_time);
        const end = new Date(end_time);

        // 🔥 Create a DAY key (IMPORTANT for upsert)
        const day = new Date(start);
        day.setHours(0, 0, 0, 0);

        /**
         * MATCH LOGIC:
         * Same employee + same app + same window + same day
         * (Exactly like your .NET Mongo filter)
         */
        const filter = {
            employee_id,
            app_name,
            window_title,
            day // <-- stable field (prevents duplicates)
        };

        const update = {
            $setOnInsert: {
                employee_id,
                app_name,
                window_title,
                start_time: start,
                day,
                created_at: new Date()
            },
            $set: {
                end_time: end,
                updated_at: new Date()
            },
            // 🔥 IMPORTANT: Increment ONLY delta duration
            $inc: {
                duration_seconds: Math.max(1, duration_seconds || 1)
            }
        };

        const options = { upsert: true };

        const result = await ActivityLog.updateOne(filter, update, options);

        res.status(200).json({
            success: true,
            message: result.upsertedCount
                ? "New session created"
                : "Session updated (duration incremented)",
        });

    } catch (error) {
        console.error("Activity tracking error:", error);
        res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};