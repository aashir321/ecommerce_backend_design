require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/product');

const { products } = require('./data/products');

async function seedProducts() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('DB Connected');

        await Product.deleteMany({});
        const inserted = await Product.insertMany(products);

        console.log(`Data Inserted Successfully: ${inserted.length} products`);
    } catch (err) {
        console.error('Seed failed:', err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedProducts();