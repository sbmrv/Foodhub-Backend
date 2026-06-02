const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
    order_id: String,
    user_id: String,
    user_name: String,
    user_email: String,
    user_phone: String,
    restaurant_id: Number,
    restaurant_name: String,
    items: Array,
    sub_total: Number,
    delivery_address: String,
    payment_method: { type: String, enum: ["cod", "online"] },
    payment_status: { type: String, default: "pending" },
    order_status: { type: String, default: "placed" },
    razorpay_order_id: String,
    razorpay_payment_id: String,
    driver: {
        driver_id: Number,
        name: String,
        phone: String,
        vehicle: String,
    },
    created_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model("orders", orderSchema, "orders");
