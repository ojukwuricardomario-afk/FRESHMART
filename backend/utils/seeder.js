/**
 * FreshMart Database Seeder
 * Run: node backend/utils/seeder.js
 * Run with --destroy flag to clear all data: node backend/utils/seeder.js --destroy
 */

require('dotenv').config();
const mongoose = require('mongoose');

const connectDB = require('../config/database');
const User = require('../models/User');
const Product = require('../models/Product');
const { Coupon } = require('../models/Misc');
const Order = require('../models/Order');

const users = [
  { firstName: 'Super', lastName: 'Admin', email: 'admin@freshmart.com', password: 'Admin@12345', role: 'superadmin', isEmailVerified: true, isActive: true, phone: '08012345678' },
  { firstName: 'Chidi', lastName: 'Okafor', email: 'manager@freshmart.com', password: 'Manager@123', role: 'admin', isEmailVerified: true, isActive: true, phone: '08023456789' },
  { firstName: 'Amaka', lastName: 'Nwosu', email: 'amaka@example.com', password: 'User@12345', role: 'user', isEmailVerified: true, isActive: true, phone: '08034567890', addresses: [{ label: 'Home', fullName: 'Amaka Nwosu', phone: '08034567890', street: '15 Admiralty Way', city: 'Lagos', state: 'Lagos', country: 'Nigeria', isDefault: true }] },
  { firstName: 'Kunle', lastName: 'Adeyemi', email: 'kunle@example.com', password: 'User@12345', role: 'user', isEmailVerified: true, isActive: true, phone: '08045678901' }
];

const products = [
  { name: 'Organic Avocado (Pack of 4)', sku: 'FV-AVO-001', description: 'Premium organic avocados sourced from the best farms. Rich in healthy fats, perfect for guacamole or toast.', shortDescription: 'Ripe organic avocados, pack of 4', category: 'Fruits & Vegetables', brand: 'FreshFarm', price: 2800, discountPrice: 2400, unit: 'pack', weight: 800, stock: 150, isFeatured: true, isOrganic: true, isBestSeller: true, images: [{ url: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=400', isMain: true }], tags: ['organic', 'fruit', 'healthy', 'avocado'], ratings: 4.8, numReviews: 124, expiryDate: new Date(Date.now() + 7 * 86400000) },
  { name: 'Fresh Tomatoes (1kg)', sku: 'FV-TOM-001', description: 'Locally sourced fresh tomatoes, hand-picked daily for maximum freshness. Perfect for stews and salads.', category: 'Fruits & Vegetables', brand: 'LocalFarm', price: 1200, unit: 'kg', weight: 1000, stock: 500, isBestSeller: true, images: [{ url: 'https://images.unsplash.com/photo-1546470427-e26264be0b3a?w=400', isMain: true }], tags: ['tomato', 'vegetable', 'fresh', 'cooking'], ratings: 4.5, numReviews: 89 },
  { name: 'Sweet Pineapple (Medium)', sku: 'FV-PIN-001', description: 'Juicy, sun-ripened Nigerian pineapples. Sweet, fragrant and packed with vitamin C.', category: 'Fruits & Vegetables', brand: 'TropicalFresh', price: 1800, discountPrice: 1500, unit: 'piece', stock: 80, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1490885578174-acda8905c2c6?w=400', isMain: true }], tags: ['pineapple', 'tropical', 'fruit', 'fresh'], ratings: 4.7, numReviews: 67, expiryDate: new Date(Date.now() + 5 * 86400000) },
  { name: 'Peak Milk Evaporated (410g)', sku: 'DE-PME-001', description: "Nigeria's favourite evaporated milk. Creamy, rich and perfect for tea, coffee, cereals and baking.", category: 'Dairy & Eggs', brand: 'Peak', price: 750, unit: 'piece', weight: 410, stock: 800, isFeatured: true, isBestSeller: true, images: [{ url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400', isMain: true }], tags: ['milk', 'dairy', 'evaporated', 'peak'], ratings: 4.9, numReviews: 312, expiryDate: new Date(Date.now() + 365 * 86400000) },
  { name: 'Farm Fresh Eggs (Crate of 30)', sku: 'DE-EGG-001', description: 'Farm-fresh brown eggs from free-range hens. Rich yolks, thick whites — perfect for breakfast and baking.', category: 'Dairy & Eggs', brand: 'PoultryCare', price: 4500, discountPrice: 4200, unit: 'crate', weight: 1800, stock: 200, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400', isMain: true }], tags: ['eggs', 'dairy', 'protein', 'farm', 'fresh'], ratings: 4.8, numReviews: 256, expiryDate: new Date(Date.now() + 21 * 86400000) },
  { name: 'Greek Yoghurt Plain (500g)', sku: 'DE-GYO-001', description: 'Thick, creamy Greek-style yoghurt. High in protein, probiotics and calcium.', category: 'Dairy & Eggs', brand: 'DairyCrest', price: 2200, discountPrice: 1900, unit: 'piece', weight: 500, stock: 90, isNewArrival: true, isOrganic: true, images: [{ url: 'https://images.unsplash.com/photo-1571212515416-fef01fc43637?w=400', isMain: true }], tags: ['yoghurt', 'dairy', 'protein', 'healthy', 'greek'], ratings: 4.6, numReviews: 78, expiryDate: new Date(Date.now() + 14 * 86400000) },
  { name: 'Chicken Thighs Boneless (1kg)', sku: 'MS-CHT-001', description: 'Premium boneless, skinless chicken thighs. Juicy, tender and perfect for grilling, stewing or frying.', category: 'Meat & Seafood', brand: 'FreshMeat', price: 5500, discountPrice: 5000, unit: 'kg', weight: 1000, stock: 80, isFeatured: true, isBestSeller: true, images: [{ url: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400', isMain: true }], tags: ['chicken', 'meat', 'protein', 'boneless'], ratings: 4.7, numReviews: 134, expiryDate: new Date(Date.now() + 3 * 86400000) },
  { name: 'Coca-Cola Can (330ml x 24)', sku: 'BEV-COK-001', description: 'The classic Coca-Cola in a 24-pack of 330ml cans. Cold and refreshing, perfect for any occasion.', category: 'Beverages', brand: 'Coca-Cola', price: 7200, discountPrice: 6500, unit: 'pack', weight: 7920, stock: 300, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400', isMain: true }], tags: ['coca-cola', 'soda', 'drinks', 'beverage', 'coke'], ratings: 4.8, numReviews: 445, expiryDate: new Date(Date.now() + 180 * 86400000) },
  { name: 'Chivita Juice Orange (1 litre)', sku: 'BEV-CHI-001', description: "Nigeria's favourite fruit juice. Made from freshly squeezed oranges, rich in Vitamin C. No artificial flavours.", category: 'Beverages', brand: 'Chivita', price: 1200, unit: 'piece', weight: 1000, stock: 600, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=400', isMain: true }], tags: ['juice', 'orange', 'chivita', 'vitamin-c', 'beverage'], ratings: 4.6, numReviews: 289, expiryDate: new Date(Date.now() + 60 * 86400000) },
  { name: 'Pringles Original (165g)', sku: 'SN-PRI-001', description: "The original Pringles chips. Crunchy, salted and perfectly seasoned. Once you pop, you can't stop!", category: 'Snacks & Chips', brand: 'Pringles', price: 2800, discountPrice: 2500, unit: 'piece', weight: 165, stock: 350, isBestSeller: true, images: [{ url: 'https://images.unsplash.com/photo-1528893588436-fc05dad42cde?w=400', isMain: true }], tags: ['pringles', 'chips', 'snack', 'crisps'], ratings: 4.8, numReviews: 523, expiryDate: new Date(Date.now() + 120 * 86400000) },
  { name: 'Gala Sausage Roll (40 pack)', sku: 'SN-GAL-001', description: "Nigeria's iconic Gala sausage roll. Flaky pastry filled with spiced sausage meat.", category: 'Snacks & Chips', brand: 'UAC Foods', price: 8000, discountPrice: 7200, unit: 'pack', stock: 200, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=400', isMain: true }], tags: ['gala', 'sausage roll', 'snack', 'nigerian', 'pastry'], ratings: 4.9, numReviews: 612 },
  { name: 'Quaker Oats (1kg)', sku: 'CB-OAT-001', description: 'Heart-healthy whole grain oats. A nutritious, filling breakfast ready in minutes.', shortDescription: 'Whole grain oats, 1kg pack', category: 'Cereals & Breakfast', brand: 'Quaker', price: 3200, unit: 'pack', weight: 1000, stock: 450, isFeatured: true, isBestSeller: true, images: [{ url: 'https://images.unsplash.com/photo-1517686469429-8bdb88b9f907?w=400', isMain: true }], tags: ['oats', 'breakfast', 'healthy', 'quaker', 'fibre'], ratings: 4.8, numReviews: 389, expiryDate: new Date(Date.now() + 365 * 86400000) },
  { name: 'Maggi Seasoning Cubes (120 cubes)', sku: 'CS-MAG-001', description: "Nigeria's most popular seasoning. Maggi cubes add rich umami flavour to soups, stews and rice dishes.", category: 'Condiments & Sauces', brand: 'Nestle', price: 1500, unit: 'pack', stock: 1000, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1535400255456-982e3f9ac938?w=400', isMain: true }], tags: ['maggi', 'seasoning', 'cooking', 'nigerian', 'cubes'], ratings: 4.9, numReviews: 845 },
  { name: 'Royal Stallion Thai Rice (25kg)', sku: 'PR-RST-001', description: 'Premium long-grain Thai parboiled rice. Fluffy, fragrant and perfect for jollof, fried rice and white rice.', category: 'Pasta & Rice', brand: 'Royal Stallion', price: 42000, discountPrice: 38000, unit: 'bag', weight: 25000, stock: 150, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=400', isMain: true }], tags: ['rice', 'thai rice', 'jollof', 'cooking', 'parboiled'], ratings: 4.9, numReviews: 1089 },
  { name: 'Honeywell Semovita (2kg)', sku: 'PR-SEM-001', description: 'Premium quality semolina flour for making the perfect semo. Smooth, stretchy and ideal with all Nigerian soups.', category: 'Pasta & Rice', brand: 'Honeywell', price: 3200, unit: 'pack', weight: 2000, stock: 600, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', isMain: true }], tags: ['semovita', 'semo', 'semolina', 'honeywell', 'swallow'], ratings: 4.8, numReviews: 567 },
  { name: 'Ariel Washing Powder (4kg)', sku: 'CH-ARI-001', description: 'Ariel automatic washing powder. Outstanding stain removal in just one wash. Works in all water temperatures.', category: 'Cleaning & Household', brand: 'Ariel', price: 6500, discountPrice: 5800, unit: 'pack', weight: 4000, stock: 220, isBestSeller: true, images: [{ url: 'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400', isMain: true }], tags: ['washing powder', 'ariel', 'detergent', 'laundry', 'cleaning'], ratings: 4.6, numReviews: 289 },
  { name: 'Dove Beauty Bar Soap (6-pack)', sku: 'PC-DOV-001', description: 'Dove cream bar with quarter moisturising cream. Gentler than ordinary soap, leaving skin soft and smooth.', category: 'Personal Care', brand: 'Dove', price: 4200, discountPrice: 3800, unit: 'pack', weight: 600, stock: 350, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1631390698397-39f68b4b2478?w=400', isMain: true }], tags: ['dove', 'soap', 'moisturising', 'beauty', 'personal care'], ratings: 4.8, numReviews: 456 },
  { name: 'Frozen Chicken Wings (2kg)', sku: 'FF-CHW-001', description: 'Premium frozen chicken wings, pre-marinated and ready to cook. Perfect for grilling, frying or baking.', category: 'Frozen Foods', brand: 'ChillFresh', price: 7500, discountPrice: 6500, unit: 'pack', weight: 2000, stock: 120, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400', isMain: true }], tags: ['chicken wings', 'frozen', 'protein', 'grilling'], ratings: 4.6, numReviews: 189, flashSale: { isActive: true, price: 5500, startTime: new Date(), endTime: new Date(Date.now() + 6 * 3600000), quantityLimit: 50, soldCount: 28 } },
  { name: 'McCain French Fries (1kg)', sku: 'FF-MCC-001', description: 'Classic McCain straight-cut French fries. Quick to cook, deliciously crispy and perfect for any meal.', category: 'Frozen Foods', brand: 'McCain', price: 4500, discountPrice: 3900, unit: 'pack', weight: 1000, stock: 200, isBestSeller: true, isFeatured: true, images: [{ url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400', isMain: true }], tags: ['french fries', 'mccain', 'frozen', 'potato'], ratings: 4.7, numReviews: 334, flashSale: { isActive: true, price: 3200, startTime: new Date(), endTime: new Date(Date.now() + 6 * 3600000), quantityLimit: 100, soldCount: 67 } },
  { name: 'Fresh Atlantic Salmon Fillet (500g)', sku: 'MS-SAL-001', description: 'Wild-caught Atlantic salmon fillets. Rich in omega-3 fatty acids, fresh and ready to cook. Skin-on.', category: 'Meat & Seafood', brand: 'OceanFresh', price: 8500, discountPrice: 7500, unit: 'piece', weight: 500, stock: 40, isFeatured: true, isNewArrival: true, images: [{ url: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400', isMain: true }], tags: ['salmon', 'seafood', 'fish', 'omega3', 'healthy'], ratings: 4.9, numReviews: 67, expiryDate: new Date(Date.now() + 2 * 86400000) }
];

const coupons = [
  { code: 'WELCOME10', description: '10% off for new customers', type: 'percentage', value: 10, maxDiscount: 2000, minOrderAmount: 5000, maxUses: 1000, perUserLimit: 1, isActive: true, startDate: new Date(), endDate: new Date(Date.now() + 90 * 86400000) },
  { code: 'FRESH500', description: 'N500 off on orders above N10,000', type: 'fixed', value: 500, minOrderAmount: 10000, maxUses: 500, perUserLimit: 2, isActive: true, startDate: new Date(), endDate: new Date(Date.now() + 30 * 86400000) },
  { code: 'FREESHIP', description: 'Free delivery on any order', type: 'free_shipping', minOrderAmount: 0, maxUses: 200, perUserLimit: 1, isActive: true, startDate: new Date(), endDate: new Date(Date.now() + 7 * 86400000) },
  { code: 'MEGA25', description: '25% off storewide', type: 'percentage', value: 25, maxDiscount: 5000, minOrderAmount: 15000, maxUses: 100, perUserLimit: 1, isActive: true, startDate: new Date(), endDate: new Date(Date.now() + 3 * 86400000) }
];

const importData = async () => {
  try {
    await connectDB();
    console.log('\n Seeding FreshMart database...\n');

    await User.deleteMany();
    await Product.deleteMany();
    await Coupon.deleteMany();
    await Order.deleteMany();
    console.log('Cleared existing data');

    const createdUsers = await User.create(users);
    const adminUser = createdUsers.find(u => u.role === 'superadmin');
    const regularUser = createdUsers.find(u => u.role === 'user');
    console.log(`Created ${createdUsers.length} users`);

    const productData = products.map(p => ({ ...p, createdBy: adminUser._id }));
    const createdProducts = await Product.create(productData);
    console.log(`Created ${createdProducts.length} products`);

    const couponData = coupons.map(c => ({ ...c, createdBy: adminUser._id }));
    await Coupon.create(couponData);
    console.log('Created 4 coupons: WELCOME10, FRESH500, FREESHIP, MEGA25');

    // Sample orders
    const sampleOrders = [];
    for (let i = 0; i < 20; i++) {
      const prod = createdProducts[Math.floor(Math.random() * createdProducts.length)];
      const qty = Math.floor(Math.random() * 3) + 1;
      const price = prod.discountPrice || prod.price;
      const subtotal = price * qty;
      const deliveryFee = subtotal >= 15000 ? 0 : 800;
      const tax = Math.round(subtotal * 0.075);
      const total = subtotal + deliveryFee + tax;
      const daysAgo = Math.floor(Math.random() * 30);
      const statuses = ['pending','confirmed','processing','delivered','delivered'];
      sampleOrders.push({
        user: regularUser._id,
        items: [{ product: prod._id, name: prod.name, image: prod.images?.[0]?.url, price: prod.price, discountPrice: prod.discountPrice, quantity: qty, sku: prod.sku, unit: prod.unit }],
        shippingAddress: { fullName: 'Amaka Nwosu', phone: '08034567890', street: '15 Admiralty Way', city: 'Lagos', state: 'Lagos', country: 'Nigeria' },
        delivery: { method: 'standard', fee: deliveryFee },
        payment: { method: 'paystack', status: 'paid', transactionId: `TXN${Date.now()}${i}`, reference: `FM-${Date.now()}${i}`, paidAt: new Date() },
        pricing: { subtotal, couponDiscount: 0, deliveryFee, tax, total },
        status: statuses[Math.floor(Math.random() * statuses.length)],
        statusHistory: [{ status: 'pending', note: 'Order placed', timestamp: new Date(Date.now() - daysAgo * 86400000) }],
        createdAt: new Date(Date.now() - daysAgo * 86400000)
      });
    }
    await Order.create(sampleOrders);
    console.log(`Created ${sampleOrders.length} sample orders`);

    console.log('\n Database seeding complete!');
    console.log('Admin:  admin@freshmart.com / Admin@12345');
    console.log('User:   amaka@example.com / User@12345');
    console.log('Store:  http://localhost:5000');
    console.log('Admin:  http://localhost:5000/admin\n');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

const destroyData = async () => {
  try {
    await connectDB();
    await User.deleteMany();
    await Product.deleteMany();
    await Coupon.deleteMany();
    await Order.deleteMany();
    console.log('All data destroyed.');
    process.exit(0);
  } catch (error) {
    console.error('Destroy failed:', error);
    process.exit(1);
  }
};

if (process.argv[2] === '--destroy') destroyData();
else importData();
