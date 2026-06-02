const Restaurant = require("../Models/restaurant");
const Menu = require("../Models/menu");
const Location = require("../Models/locations");
const MealType = require("../Models/mealType");

const parseCuisine = (cuisineIds) => {
    const names = {
        1: "North Indian",
        2: "South Indian",
        3: "Chinese",
        4: "Fast Food",
        5: "Street Food",
    };
    return (cuisineIds || []).map((id) => ({
        id: Number(id),
        name: names[id] || "Other",
    }));
};

const parseMealTypes = (mealTypeIds) => {
    return (mealTypeIds || []).map((id) => ({ id: Number(id) }));
};

exports.login = (req, res) => {
    const { email, password } = req.body;
    const adminEmail = process.env.ADMIN_EMAIL || "admin@foodhub.com";
    const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

    if (email === adminEmail && password === adminPassword) {
        return res.status(200).json({
            message: "Admin login successful",
            token: process.env.ADMIN_TOKEN || "foodhub-admin-secret",
        });
    }
    return res.status(401).json({ message: "Invalid admin credentials" });
};

exports.getRestaurants = async (req, res) => {
    try {
        const restaurants = await Restaurant.find().sort({ restaurant_id: -1 });
        res.status(200).json({ restaurants });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.addRestaurant = async (req, res) => {
    try {
        const body = req.body;
        const last = await Restaurant.findOne({ restaurant_id: { $exists: true, $ne: null } }).sort({ restaurant_id: -1 });
        const count = await Restaurant.countDocuments();
        const nextId = last?.restaurant_id ? last.restaurant_id + 1 : count + 1;
        const stringId = body._id || String(nextId);

        const thumb = body.thumb
            ? typeof body.thumb === "string"
                ? body.thumb.split(",").map((s) => s.trim())
                : body.thumb
            : ["Assets/breakfast.jpg"];

        const restaurant = new Restaurant({
            _id: stringId,
            restaurant_id: nextId,
            name: body.name,
            city: body.city,
            location_id: Number(body.location_id),
            city_id: Number(body.city_id) || 12,
            locality: body.locality,
            thumb,
            aggregate_rating: Number(body.aggregate_rating) || 4,
            rating_text: body.rating_text || "Good",
            min_price: Number(body.min_price),
            contact_number: Number(body.contact_number),
            cuisine: parseCuisine(body.cuisine),
            image: body.image || "Assets/breakfast.jpg",
            mealtype_id: parseMealTypes(body.mealtype_id),
        });

        await restaurant.save();
        res.status(201).json({
            message: "Restaurant added successfully",
            restaurant,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteRestaurant = async (req, res) => {
    try {
        await Restaurant.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Restaurant deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getMenus = async (req, res) => {
    try {
        const menus = await Menu.find().sort({ restaurant_id: 1 });
        res.status(200).json({ menus });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.addMenu = async (req, res) => {
    try {
        const { restaurant_id, menuCard } = req.body;
        const restId = Number(restaurant_id);

        const items = (menuCard || []).map((item) => ({
            name: item.name,
            price: Number(item.price),
            desc: item.desc || "",
            image: item.image || "Assets/breakfast.jpg",
            qty: 0,
        }));

        const existing = await Menu.findOne({ restaurant_id: restId });
        if (existing) {
            existing.menuCard = items;
            await existing.save();
            return res.status(200).json({
                message: "Menu updated successfully",
                menu: existing,
            });
        }

        const menu = new Menu({ restaurant_id: restId, menuCard: items });
        await menu.save();
        res.status(201).json({
            message: "Menu added successfully",
            menu,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteMenu = async (req, res) => {
    try {
        await Menu.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Menu deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getLocations = async (req, res) => {
    try {
        const locations = await Location.find();
        res.status(200).json({ locations });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getMealTypes = async (req, res) => {
    try {
        const mealtypes = await MealType.find();
        res.status(200).json({ mealtypes });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
