const Order = require("../Models/order");
const Driver = require("../Models/driver");
const { v4: uuidv4 } = require("uuid");

const DEFAULT_DRIVERS = [
    { driver_id: 1, name: "Ramesh Kumar", phone: "9876543210", vehicle: "Bike" },
    { driver_id: 2, name: "Suresh Patil", phone: "9876543211", vehicle: "Scooter" },
    { driver_id: 3, name: "Amit Singh", phone: "9876543212", vehicle: "Bike" },
    { driver_id: 4, name: "Vikram Rao", phone: "9876543213", vehicle: "Car" },
];

const ensureDrivers = async () => {
    const count = await Driver.countDocuments();
    if (count === 0) {
        await Driver.insertMany(DEFAULT_DRIVERS.map((d) => ({ ...d, is_available: true })));
    }
};

const assignDriver = async () => {
    await ensureDrivers();
    const drivers = await Driver.find({ is_available: true });
    const pool = drivers.length ? drivers : await Driver.find();
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return {
        driver_id: picked.driver_id,
        name: picked.name,
        phone: picked.phone,
        vehicle: picked.vehicle,
    };
};

exports.createOrder = async (req, res) => {
    try {
        const body = req.body;
        const items = (body.items || []).filter((i) => i.qty > 0);

        if (!items.length) {
            return res.status(400).json({ message: "Add at least one item to place order" });
        }

        const driver = await assignDriver();
        const orderId = `FH-${uuidv4().slice(0, 8).toUpperCase()}`;
        const paymentMethod = body.payment_method === "online" ? "online" : "cod";

        const order = new Order({
            order_id: orderId,
            user_id: body.user_id || "",
            user_name: body.user_name,
            user_email: body.user_email,
            user_phone: body.user_phone,
            restaurant_id: Number(body.restaurant_id),
            restaurant_name: body.restaurant_name,
            items,
            sub_total: Number(body.sub_total),
            delivery_address: body.delivery_address,
            payment_method: paymentMethod,
            payment_status: paymentMethod === "cod" ? "cod_pending" : "pending",
            order_status: "placed",
            driver,
        });

        await order.save();

        res.status(201).json({
            message: "Order placed successfully",
            order,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getUserOrderHistory = async (req, res) => {
    try {
        const email = (req.query.email || "").trim().toLowerCase();
        if (!email) {
            return res.status(400).json({ message: "Email is required to fetch order history" });
        }

        const orders = await Order.find({
            user_email: { $regex: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
        }).sort({ created_at: -1 });

        res.status(200).json({
            message: "Order history fetched",
            count: orders.length,
            orders,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getOrderById = async (req, res) => {
    try {
        const order = await Order.findOne({ order_id: req.params.orderId });
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }
        res.status(200).json({ order });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updatePaymentStatus = async (req, res) => {
    try {
        const { order_id, payment_status } = req.body;
        const order = await Order.findOneAndUpdate(
            { order_id },
            { payment_status, order_status: "confirmed" },
            { new: true }
        );
        res.status(200).json({ order });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
