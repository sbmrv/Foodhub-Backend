module.exports = (req, res, next) => {
    const token = req.headers["x-admin-token"];
    const expected = process.env.ADMIN_TOKEN || "foodhub-admin-secret";

    if (!token || token !== expected) {
        return res.status(401).json({ message: "Unauthorized. Admin login required." });
    }
    next();
};
