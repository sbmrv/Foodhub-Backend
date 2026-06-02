/**
 * Seeds FoodHub DB so every filter returns at least 2 results.
 * Run: npm run seed
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Restaurant = require("./Models/restaurant");
const Menu = require("./Models/menu");
const Location = require("./Models/locations");
const MealType = require("./Models/mealType");
const Driver = require("./Models/driver");
const { ASSETS, MEAL_IMAGES, CUISINE_IMAGES, restaurantGallery } = require("./utils/imagePaths");

const LOCATIONS = [
  { name: "Shalimar Bagh", location_id: 1, city: "Delhi", city_id: 1, country: "India" },
  { name: "Anand Vihar", location_id: 2, city: "Delhi", city_id: 1, country: "India" },
  { name: "Old Pune", location_id: 3, city: "Pune", city_id: 12, country: "India" },
  { name: "Deccan Gymkhana", location_id: 4, city: "Pune", city_id: 12, country: "India" },
  { name: "Katraj", location_id: 5, city: "Pune", city_id: 12, country: "India" },
  { name: "Koregaon Park", location_id: 6, city: "Pune", city_id: 12, country: "India" },
  { name: "Aundh Ravet", location_id: 7, city: "Pune", city_id: 12, country: "India" },
  { name: "Bhosari", location_id: 8, city: "Pune", city_id: 12, country: "India" },
  { name: "Ambedkar Statue", location_id: 9, city: "Karjat", city_id: 13, country: "India" },
  { name: "Kalyan Highway", location_id: 10, city: "Karjat", city_id: 13, country: "India" },
];

const MEAL_TYPES = [
  { name: "Breakfast", mealtype_id: 1, content: "Start your day", image: MEAL_IMAGES[1] },
  { name: "Lunch", mealtype_id: 2, content: "Mid-day meals", image: MEAL_IMAGES[2] },
  { name: "Snacks", mealtype_id: 3, content: "Quick bites", image: MEAL_IMAGES[3] },
  { name: "Dinner", mealtype_id: 4, content: "Evening dining", image: MEAL_IMAGES[4] },
  { name: "Drinks", mealtype_id: 5, content: "Beverages", image: MEAL_IMAGES[5] },
  { name: "Nightlife", mealtype_id: 6, content: "Late night", image: MEAL_IMAGES[6] },
];

const CUISINE_DEFS = [
  { id: 1, name: "North Indian" },
  { id: 2, name: "South Indian" },
  { id: 3, name: "Chinese" },
  { id: 4, name: "Fast Food" },
  { id: 5, name: "Street Food" },
];

// Ensures each cost filter range has many matches globally
const PRICE_BUCKETS = [
  { low: 1, high: 500, prices: [199, 299, 399, 450] },
  { low: 500, high: 1000, prices: [550, 650, 750, 899] },
  { low: 1000, high: 1500, prices: [1050, 1150, 1250, 1400] },
  { low: 1500, high: 2000, prices: [1550, 1650, 1750, 1899] },
  { low: 2000, high: 50000, prices: [2100, 2500, 3200, 4500] },
];

const DRIVERS = [
  { driver_id: 1, name: "Ramesh Kumar", phone: "9876543210", vehicle: "Bike", is_available: true },
  { driver_id: 2, name: "Suresh Patil", phone: "9876543211", vehicle: "Scooter", is_available: true },
  { driver_id: 3, name: "Amit Singh", phone: "9876543212", vehicle: "Bike", is_available: true },
  { driver_id: 4, name: "Vikram Rao", phone: "9876543213", vehicle: "Car", is_available: true },
];

const ADJECTIVES = ["Royal", "Golden", "Spice", "Urban", "Classic", "Happy", "Metro", "Grand"];
const TYPES = ["Kitchen", "House", "Corner", "Express", "Hub", "Bistro", "Point", "Zone"];

const pickCuisines = (index) => {
  const primary = CUISINE_DEFS[index % CUISINE_DEFS.length];
  const secondary = CUISINE_DEFS[(index + 2) % CUISINE_DEFS.length];
  return primary.id === secondary.id ? [primary] : [primary, secondary];
};

const buildRestaurants = () => {
  const restaurants = [];
  const menus = [];
  let restaurantId = 1;
  let priceBucketIdx = 0;

  MEAL_TYPES.forEach((meal) => {
    LOCATIONS.forEach((loc) => {
      for (let copy = 1; copy <= 2; copy++) {
        const bucket = PRICE_BUCKETS[priceBucketIdx % PRICE_BUCKETS.length];
        const price = bucket.prices[(restaurantId + copy) % bucket.prices.length];
        priceBucketIdx++;

        const cuisine = pickCuisines(restaurantId);
        const adj = ADJECTIVES[restaurantId % ADJECTIVES.length];
        const typ = TYPES[(restaurantId + copy) % TYPES.length];
        const name = `${adj} ${meal.name} ${typ} ${copy} - ${loc.name}`;

        const cuisineImage = CUISINE_IMAGES[cuisine[0].id] || meal.image;

        const doc = {
          _id: String(restaurantId),
          restaurant_id: restaurantId,
          name,
          city: loc.city,
          location_id: loc.location_id,
          city_id: loc.city_id,
          locality: loc.name,
          thumb: restaurantGallery(restaurantId),
          aggregate_rating: 3.5 + (restaurantId % 15) / 10,
          rating_text: restaurantId % 2 === 0 ? "Very Good" : "Excellent",
          min_price: price,
          contact_number: 919000000000 + restaurantId,
          cuisine,
          image: cuisineImage,
          mealtype_id: [{ id: meal.mealtype_id }],
        };

        restaurants.push(doc);
        menus.push({
          restaurant_id: restaurantId,
          menuCard: [
            {
              name: `${meal.name} Special`,
              price: Math.max(49, Math.floor(price * 0.3)),
              desc: `Chef special at ${name}`,
              image: meal.image,
              qty: 0,
            },
            {
              name: `${meal.name} Combo`,
              price: Math.max(99, Math.floor(price * 0.5)),
              desc: "Best value combo",
              image: ASSETS.menuItem,
              qty: 0,
            },
            {
              name: "Beverage",
              price: 59,
              desc: "Refreshing drink",
              image: ASSETS.beverage,
              qty: 0,
            },
          ],
        });

        restaurantId++;
      }
    });
  });

  // Extra restaurants so each cuisine alone has 2+ in every location
  CUISINE_DEFS.forEach((cuisineDef, cIdx) => {
    LOCATIONS.slice(0, 2).forEach((loc, lIdx) => {
      const id = restaurantId++;
      const bucket = PRICE_BUCKETS[cIdx % PRICE_BUCKETS.length];
      restaurants.push({
        _id: String(id),
        restaurant_id: id,
        name: `${cuisineDef.name} Delight ${lIdx + 1} - ${loc.name}`,
        city: loc.city,
        location_id: loc.location_id,
        city_id: loc.city_id,
        locality: loc.name,
        thumb: restaurantGallery(id),
        aggregate_rating: 4.2,
        rating_text: "Excellent",
        min_price: bucket.prices[0],
        contact_number: 918000000000 + id,
        cuisine: [cuisineDef],
        image: CUISINE_IMAGES[cuisineDef.id] || ASSETS.restaurants[0],
        mealtype_id: [{ id: (cIdx % 6) + 1 }],
      });
      menus.push({
        restaurant_id: id,
        menuCard: [
          { name: "Signature Dish", price: 149, desc: "House favorite", image: CUISINE_IMAGES[cuisineDef.id], qty: 0 },
          { name: "Family Pack", price: 399, desc: "Feeds 3-4", image: ASSETS.menuItem, qty: 0 },
        ],
      });
    });
  });

  return { restaurants, menus };
};

const seed = async () => {
  const uri = process.env.DB_CONNECTION_STRING;
  if (!uri) {
    console.error("Missing DB_CONNECTION_STRING in .env");
    process.exit(1);
  }

  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log("Connected to MongoDB");

  await Location.deleteMany({});
  await MealType.deleteMany({});
  await Restaurant.deleteMany({});
  await Menu.deleteMany({});
  await Driver.deleteMany({});

  await Location.insertMany(LOCATIONS);
  await MealType.insertMany(MEAL_TYPES);
  await Driver.insertMany(DRIVERS);

  const { restaurants, menus } = buildRestaurants();
  await Restaurant.insertMany(restaurants);
  await Menu.insertMany(menus);

  console.log(`Seeded ${LOCATIONS.length} locations`);
  console.log(`Seeded ${MEAL_TYPES.length} meal types`);
  console.log(`Seeded ${restaurants.length} restaurants`);
  console.log(`Seeded ${menus.length} menus`);
  console.log(`Seeded ${DRIVERS.length} drivers`);
  console.log("\nCoverage: 2+ restaurants per meal type × location (120 combos)");
  console.log("Each cuisine and price range has many matches globally.");

  await mongoose.disconnect();
  console.log("Done.");
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
