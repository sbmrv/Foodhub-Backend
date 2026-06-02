require("dotenv").config();
const crypto = require("crypto");
const Razorpay = require("razorpay");
const Order = require("../Models/order");

const getRazorpayKeys = () => ({
    key_id: process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_TEST_KEY,
    key_secret: process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET_KEY,
});

const getRazorpayInstance = () => {
    const { key_id, key_secret } = getRazorpayKeys();
    if (!key_id || !key_secret) {
        throw new Error(
            "Set RAZORPAY_TEST_KEY and RAZORPAY_SECRET_KEY (or RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) in .env"
        );
    }
    return new Razorpay({ key_id, key_secret });
};

/** Create Razorpay order — POST /payment */
exports.createRazorpayOrder = async (req, res) => {
    try {
        const { amount, email, mobileNo, orderId } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({ message: "Invalid amount" });
        }

        const razorpay = getRazorpayInstance();
        const amountPaise = Math.round(Number(amount) * 100);

        const razorpayOrder = await razorpay.orders.create({
            amount: amountPaise,
            currency: "INR",
            receipt: orderId || `receipt_${Date.now()}`,
            notes: {
                foodhub_order_id: orderId || "",
                email: email || "",
                mobile: mobileNo ? String(mobileNo) : "",
            },
        });

        res.status(200).json({
            key_id: getRazorpayKeys().key_id,
            razorpay_order_id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            foodhub_order_id: orderId,
        });
    } catch (error) {
        console.error("Razorpay create order error:", error);
        res.status(500).json({
            message: error.message || "Error creating Razorpay order",
        });
    }
};

/** Verify payment signature — POST /payment/verify */
exports.verifyRazorpayPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            foodhub_order_id,
        } = req.body;

        const secret = getRazorpayKeys().key_secret;
        if (!secret) {
            return res.status(500).json({ message: "Razorpay secret not configured" });
        }

        const body = `${razorpay_order_id}|${razorpay_payment_id}`;
        const expectedSignature = crypto
            .createHmac("sha256", secret)
            .update(body)
            .digest("hex");

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ message: "Invalid payment signature" });
        }

        let order = null;
        if (foodhub_order_id) {
            order = await Order.findOneAndUpdate(
                { order_id: foodhub_order_id },
                {
                    payment_status: "paid",
                    order_status: "confirmed",
                    razorpay_order_id,
                    razorpay_payment_id,
                },
                { new: true }
            );
        }

        res.status(200).json({
            message: "Payment verified successfully",
            order,
        });
    } catch (error) {
        console.error("Razorpay verify error:", error);
        res.status(500).json({ message: error.message || "Payment verification failed" });
    }
};

/** Razorpay webhook — POST /payment/webhook */
exports.razorpayWebhook = async (req, res) => {
    try {
        const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
        if (!webhookSecret) {
            return res.status(500).json({ message: "RAZORPAY_WEBHOOK_SECRET not configured" });
        }

        const signature = req.headers["x-razorpay-signature"];
        const body = JSON.stringify(req.body);
        const expected = crypto
            .createHmac("sha256", webhookSecret)
            .update(body)
            .digest("hex");

        if (signature !== expected) {
            return res.status(400).json({ message: "Invalid webhook signature" });
        }

        const event = req.body.event;
        const payment = req.body.payload?.payment?.entity;

        if (event === "payment.captured" && payment) {
            const foodhubOrderId = payment.notes?.foodhub_order_id;
            if (foodhubOrderId) {
                await Order.findOneAndUpdate(
                    { order_id: foodhubOrderId },
                    {
                        payment_status: "paid",
                        order_status: "confirmed",
                        razorpay_payment_id: payment.id,
                        razorpay_order_id: payment.order_id,
                    }
                );
            }
        }

        res.status(200).json({ status: "ok" });
    } catch (error) {
        console.error("Webhook error:", error);
        res.status(500).json({ message: error.message });
    }
};
