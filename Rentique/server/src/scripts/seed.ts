import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { logger } from '../config/logger.js';
import { Category } from '../models/Category.model.js';
import { ListerProfile } from '../models/ListerProfile.model.js';
import { Product } from '../models/Product.model.js';
import { User } from '../models/User.model.js';

async function seed() {
  await connectDatabase();

  const categoriesData = [
    { name: 'Ethnic Wear', slug: 'ethnic-wear', description: 'Lehengas, Sarees, Sherwanis, Kurtas' },
    { name: 'Western Wear', slug: 'western-wear', description: 'Gowns, Evening Dresses, Suits' },
    { name: 'Jewellery', slug: 'jewellery', description: 'Statement sets, earrings, necklaces' },
    { name: 'Handbags', slug: 'handbags', description: 'Designer clutches and handbags' },
    { name: 'Footwear', slug: 'footwear', description: 'Occasion heels, juttis, formal shoes' },
    { name: 'Accessories', slug: 'accessories', description: 'Watches, sunglasses, belts' },
  ];

  const categories = [];
  for (const cat of categoriesData) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    categories.push(doc);
  }

  const listerPass = await bcrypt.hash('Lister@12345', 12);
  const listerUser = await User.findOneAndUpdate(
    { email: 'boutique@rentique.in' },
    {
      $setOnInsert: {
        full_name: 'The Style Studio',
        email: 'boutique@rentique.in',
        password_hash: listerPass,
        city: 'New Delhi',
        state: 'Delhi',
        role: 'LISTER',
        email_verified: true,
        phone_verified: true,
      },
    },
    { upsert: true, new: true }
  );

  const listerProfile = await ListerProfile.findOneAndUpdate(
    { user_id: listerUser._id },
    {
      $setOnInsert: {
        user_id: listerUser._id,
        lister_type: 'BUSINESS',
        business_name: 'The Style Studio',
        business_description: 'Curated bridal and evening occasion rentals in South Delhi.',
        public_location: 'Hauz Khas, New Delhi',
        verification_status: 'VERIFIED',
        contact_visibility: 'PLATFORM_ONLY',
      },
    },
    { upsert: true, new: true }
  );

  const existingProducts = await Product.countDocuments();
  if (existingProducts === 0) {
    await Product.create([
      {
        lister_id: listerProfile._id,
        category_id: categories[0]._id,
        title: 'Crimson Embroidered Bridal Lehenga',
        description: 'Hand-embroidered raw silk bridal lehenga worn once for a reception.',
        brand: 'Sabyasachi Inspired',
        gender_style: 'WOMEN',
        size: 'M',
        colour: 'Crimson',
        material: 'Raw Silk',
        occasion: ['Wedding', 'Reception'],
        condition: 'LIKE_NEW',
        usage_count: 1,
        rental_price_per_day: 250000, // ₹2,500
        security_deposit: 500000, // ₹5,000
        cleaning_fee: 35000, // ₹350
        min_duration: 2,
        max_duration: 10,
        city: 'New Delhi',
        state: 'Delhi',
        public_location: 'Hauz Khas, New Delhi',
        status: 'APPROVED',
        images: [
          {
            image_url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800',
            image_type: 'FRONT',
            is_primary: true,
            display_order: 0,
          },
        ],
      },
      {
        lister_id: listerProfile._id,
        category_id: categories[1]._id,
        title: 'Champagne Satin Evening Gown',
        description: 'Minimalist draped satin evening gown ideal for cocktail parties.',
        brand: 'Aritzia',
        gender_style: 'WOMEN',
        size: 'S',
        colour: 'Champagne',
        material: 'Silk Satin',
        occasion: ['Party', 'Formal'],
        condition: 'BRAND_NEW',
        usage_count: 0,
        rental_price_per_day: 85000, // ₹850
        security_deposit: 150000, // ₹1,500
        cleaning_fee: 15000, // ₹150
        min_duration: 1,
        max_duration: 7,
        city: 'New Delhi',
        state: 'Delhi',
        public_location: 'Hauz Khas, New Delhi',
        status: 'APPROVED',
        images: [
          {
            image_url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800',
            image_type: 'FRONT',
            is_primary: true,
            display_order: 0,
          },
        ],
      },
    ]);
  }

  logger.info('Seed completed');
  await disconnectDatabase();
}

seed().catch((err) => {
  logger.error({ err }, 'Seed failed');
  process.exit(1);
});
