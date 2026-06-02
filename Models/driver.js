const mongoose = require("mongoose");

const driverSchema = new mongoose.Schema({
    driver_id: Number,
    name: String,
    phone: String,
    vehicle: String,
    is_available: { type: Boolean, default: true },
});

module.exports = mongoose.model("drivers", driverSchema, "drivers");
