const bcrypt = require('bcryptjs');
const { env, assertRequiredEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Listing = require('../models/Listing');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { recalculateListingRatings } = require('../utils/ratingAggregator');

function offsetDays(daysFromToday) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysFromToday));
}

function buildBookingTotals(listing, checkIn, checkOut) {
  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / (24 * 60 * 60 * 1000));
  const nightlyTotal = nights * listing.pricePerNight;
  const cleaningFee = listing.cleaningFee || 0;
  const serviceFee = Math.round(nightlyTotal * 0.12 * 100) / 100;
  const totalPrice = Math.round((nightlyTotal + cleaningFee + serviceFee) * 100) / 100;
  return { nights, pricePerNight: listing.pricePerNight, nightlyTotal, cleaningFee, serviceFee, totalPrice };
}

async function seed() {
  assertRequiredEnv();
  await connectDB(env.mongoUri);
  console.info('Connected to MongoDB. Clearing existing StayNest seed collections...');

  await Promise.all([
    Review.deleteMany({}),
    Booking.deleteMany({}),
    Listing.deleteMany({}),
    User.deleteMany({}),
  ]);

  const demoPasswordHash = await bcrypt.hash('Demo@1234', 10);

  const [maya, arjun, elena, liam] = await User.create([
    {
      name: 'Maya Patel',
      email: 'host@staynest.demo',
      passwordHash: demoPasswordHash,
      role: 'host',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=240&q=80',
      bio: 'Architect and boutique host curating sunlit coastal homes and mountain cabins across India and Europe.',
    },
    {
      name: 'Arjun Mehta',
      email: 'arjun.host@staynest.demo',
      passwordHash: demoPasswordHash,
      role: 'host',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
      bio: 'Hospitality enthusiast sharing thoughtfully restored city lofts and serene retreats.',
    },
    {
      name: 'Elena Rostova',
      email: 'guest@staynest.demo',
      passwordHash: demoPasswordHash,
      role: 'guest',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=240&q=80',
      bio: 'Remote product designer always chasing quiet mornings, good coffee, and great architecture.',
    },
    {
      name: 'Liam Carter',
      email: 'liam.guest@staynest.demo',
      passwordHash: demoPasswordHash,
      role: 'guest',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80',
      bio: 'Weekend hiker and amateur photographer exploring coastlines and pine forests.',
    },
  ]);

  const listingSeeds = [
    {
      host: maya._id,
      title: 'Clifftop Glass Villa Overlooking the Arabian Sea',
      description: 'Wake up to panoramic ocean horizons in this architectural glass-and-teak villa perched above Vagator cliffs. Features an infinity plunge pool, shaded verandah, chef-ready kitchen, and direct sunset trail access.',
      category: 'Beachfront',
      propertyType: 'Villa',
      pricePerNight: 19500,
      cleaningFee: 2500,
      maxGuests: 6,
      bedrooms: 3,
      beds: 4,
      bathrooms: 3,
      address: '14 Cliffside Lane, Vagator',
      city: 'Goa',
      state: 'Goa',
      country: 'India',
      lat: 15.5988,
      lng: 73.7448,
      amenities: ['Wi-Fi', 'Kitchen', 'Pool', 'Air conditioning', 'Beach access', 'Free parking', 'Patio or balcony', 'Dedicated workspace'],
      images: [
        'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: maya._id,
      title: 'Cedar A-Frame Cabin Among Deodar Pines',
      description: 'Tucked above the quiet side of Old Manali, this handcrafted cedar A-frame blends warm minimalist interiors with roaring fireplace nights, floor-to-ceiling valley views, and crisp Himalayan air.',
      category: 'Cabins',
      propertyType: 'Cabin',
      pricePerNight: 9500,
      cleaningFee: 1200,
      maxGuests: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 2,
      address: '82 Pine Ridge Trail, Old Manali',
      city: 'Manali',
      state: 'Himachal Pradesh',
      country: 'India',
      lat: 32.2576,
      lng: 77.1815,
      amenities: ['Wi-Fi', 'Kitchen', 'Heating', 'Fireplace', 'Mountain view', 'Free parking', 'Patio or balcony', 'First aid kit'],
      images: [
        'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: arjun._id,
      title: 'Sun-Drenched Designer Loft in Bandra West',
      description: 'High-ceiling heritage loft steps away from Pali Hill cafes and art galleries. Designed with lime-washed walls, custom terrazzo counters, a quiet ergonomic desk, and blazing-fast fiber Wi-Fi.',
      category: 'City',
      propertyType: 'Loft',
      pricePerNight: 8500,
      cleaningFee: 1000,
      maxGuests: 3,
      bedrooms: 1,
      beds: 2,
      bathrooms: 1,
      address: '27 Pali Naka Road, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      lat: 19.0607,
      lng: 72.8286,
      amenities: ['Wi-Fi', 'Kitchen', 'Air conditioning', 'Dedicated workspace', 'Washer', 'Self check-in', 'TV', 'Smoke alarm'],
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: maya._id,
      title: 'Lake Pichola Terrace Suite with Fort Views',
      description: 'A serene stone-and-plaster suite overlooking calm lake waters and sandstone domes. Sip morning chai on the private jharokha terrace and stroll to old-city boutiques within five minutes.',
      category: 'Lakefront',
      propertyType: 'Apartment',
      pricePerNight: 12500,
      cleaningFee: 1500,
      maxGuests: 2,
      bedrooms: 1,
      beds: 1,
      bathrooms: 1.5,
      address: '9 Lal Ghat Promenade',
      city: 'Udaipur',
      state: 'Rajasthan',
      country: 'India',
      lat: 24.5797,
      lng: 73.6815,
      amenities: ['Wi-Fi', 'Air conditioning', 'Patio or balcony', 'Self check-in', 'Hair dryer', 'Dedicated workspace'],
      images: [
        'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: arjun._id,
      title: 'Amalfi Coastal Sanctuary with Lemon Grove',
      description: 'Restored Mediterranean stone home framed by terraced lemon trees and turquoise sea views. Enjoy slow alfresco dinners beneath a shaded pergola just minutes above the harbor.',
      category: 'Luxury',
      propertyType: 'Villa',
      pricePerNight: 32500,
      cleaningFee: 4500,
      maxGuests: 6,
      bedrooms: 3,
      beds: 3,
      bathrooms: 3,
      address: '4 Via Santa Caterina',
      city: 'Amalfi',
      state: 'Campania',
      country: 'Italy',
      lat: 40.634,
      lng: 14.6027,
      amenities: ['Wi-Fi', 'Kitchen', 'Pool', 'Air conditioning', 'Patio or balcony', 'BBQ grill', 'Beach access', 'Free parking'],
      images: [
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: maya._id,
      title: 'Kyoto Cedar Machiya Beside Bamboo Gardens',
      description: 'Thoughtfully renovated townhouse combining traditional shoji screens, tatami tea room, and a private moss courtyard with soaking tub in a whisper-quiet Higashiyama lane.',
      category: 'Design',
      propertyType: 'Entire home',
      pricePerNight: 17500,
      cleaningFee: 2200,
      maxGuests: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 1.5,
      address: '118 Higashiyama Lane',
      city: 'Kyoto',
      state: 'Kyoto',
      country: 'Japan',
      lat: 34.9988,
      lng: 135.7789,
      amenities: ['Wi-Fi', 'Kitchen', 'Heating', 'Air conditioning', 'Hot tub', 'Washer', 'Self check-in', 'Dedicated workspace'],
      images: [
        'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: arjun._id,
      title: 'Mist-Wrapped Coffee Estate Cottage in Coorg',
      description: 'Surrounded by twelve acres of organic Arabica and cardamom, this timber-and-laterite cottage offers home-roasted estate brews, birdwatching decks, and wood-fired evenings.',
      category: 'Countryside',
      propertyType: 'Cottage',
      pricePerNight: 7500,
      cleaningFee: 1000,
      maxGuests: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 2,
      address: 'Estate Road 3, Madikeri',
      city: 'Coorg',
      state: 'Karnataka',
      country: 'India',
      lat: 12.4244,
      lng: 75.7382,
      amenities: ['Wi-Fi', 'Kitchen', 'Free parking', 'Fireplace', 'Pets allowed', 'Patio or balcony', 'First aid kit'],
      images: [
        'https://images.unsplash.com/photo-1505843513577-22bb7d21e455?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: arjun._id,
      title: 'Glass-Walled Jungle Retreat in Ubud Rice Fields',
      description: 'Open-air tropical pavilion floating above emerald rice terraces. Includes an outdoor rain shower, private lap pool, yoga deck, and daily artisan breakfast delivery available on request.',
      category: 'Tropical',
      propertyType: 'Villa',
      pricePerNight: 15500,
      cleaningFee: 2000,
      maxGuests: 2,
      bedrooms: 1,
      beds: 1,
      bathrooms: 1,
      address: 'Jalan Kajeng Rice Walk',
      city: 'Ubud',
      state: 'Bali',
      country: 'Indonesia',
      lat: -8.5069,
      lng: 115.2625,
      amenities: ['Wi-Fi', 'Pool', 'Air conditioning', 'Kitchen', 'Dedicated workspace', 'Patio or balcony', 'Self check-in'],
      images: [
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: maya._id,
      title: 'Nordic Tiny Home on the Fjord Ridge',
      description: 'Compact Scandinavian timber hideaway engineered for stargazing and dramatic mountain views. Thoughtful storage, radiant heated floors, and a cedar wood deck overlooking the fjord.',
      category: 'Tiny homes',
      propertyType: 'Studio',
      pricePerNight: 11500,
      cleaningFee: 1500,
      maxGuests: 2,
      bedrooms: 1,
      beds: 1,
      bathrooms: 1,
      address: '19 Fjordvegen Overlook',
      city: 'Tromsø',
      state: 'Troms',
      country: 'Norway',
      lat: 69.6492,
      lng: 18.9553,
      amenities: ['Wi-Fi', 'Heating', 'Kitchen', 'Mountain view', 'Free parking', 'Self check-in', 'Smoke alarm'],
      images: [
        'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1523217582562-09d0def993a6?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: arjun._id,
      title: 'Alpine Chalet Suite with Heated Hot Tub',
      description: 'Post-and-beam Swiss mountain sanctuary offering direct trailhead access, panoramic snow-peak balconies, and a steaming private outdoor hot tub under alpine skies.',
      category: 'Mountain',
      propertyType: 'Cabin',
      pricePerNight: 26500,
      cleaningFee: 3500,
      maxGuests: 6,
      bedrooms: 3,
      beds: 4,
      bathrooms: 2.5,
      address: '44 Matterhornstrasse',
      city: 'Zermatt',
      state: 'Valais',
      country: 'Switzerland',
      lat: 46.0207,
      lng: 7.7491,
      amenities: ['Wi-Fi', 'Heating', 'Hot tub', 'Fireplace', 'Mountain view', 'Kitchen', 'Washer', 'Dryer'],
      images: [
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1480074568708-e7b720bb3f09?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: maya._id,
      title: 'Art Deco Penthouse Terrace in Lisbon',
      description: 'Bright corner penthouse perched above Alfama rooftops with wrap-around tiled terrace, vintage oak parquet, vinyl corner, and unbeatable sunset light over the Tagus River.',
      category: 'City',
      propertyType: 'Apartment',
      pricePerNight: 13000,
      cleaningFee: 1800,
      maxGuests: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 1.5,
      address: '62 Rua de São Pedro',
      city: 'Lisbon',
      state: 'Lisbon',
      country: 'Portugal',
      lat: 38.7117,
      lng: -9.1294,
      amenities: ['Wi-Fi', 'Kitchen', 'Air conditioning', 'Patio or balcony', 'Dedicated workspace', 'Washer', 'Self check-in', 'TV'],
      images: [
        'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
      ],
    },
    {
      host: arjun._id,
      title: 'Whitewashed Cliff Studio in Santorini',
      description: 'Sculpted Cycladic cave studio framed by crisp white arches and an intimate cliffside terrace looking straight across the caldera. Ideal for slow mornings and golden-hour escapes.',
      category: 'Beachfront',
      propertyType: 'Studio',
      pricePerNight: 22500,
      cleaningFee: 3000,
      maxGuests: 2,
      bedrooms: 1,
      beds: 1,
      bathrooms: 1,
      address: '11 Caldera Footpath, Oia',
      city: 'Santorini',
      state: 'South Aegean',
      country: 'Greece',
      lat: 36.4618,
      lng: 25.3753,
      amenities: ['Wi-Fi', 'Air conditioning', 'Hot tub', 'Patio or balcony', 'Beach access', 'Hair dryer', 'Self check-in'],
      images: [
        'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80',
      ],
    },
  ];

  const createdListings = await Listing.insertMany(listingSeeds);
  const [goaVilla, manaliCabin, mumbaiLoft, udaipurSuite, amalfiVilla, kyotoMachiya] = createdListings;

  const bookingDefinitions = [
    // Completed stays (with reviews)
    { listing: goaVilla, guest: elena, checkIn: offsetDays(-30), checkOut: offsetDays(-26), guests: 2, status: 'completed', specialRequests: 'Late afternoon arrival around 4 PM.' },
    { listing: goaVilla, guest: liam, checkIn: offsetDays(-18), checkOut: offsetDays(-15), guests: 4, status: 'completed', specialRequests: '' },
    { listing: manaliCabin, guest: elena, checkIn: offsetDays(-45), checkOut: offsetDays(-41), guests: 2, status: 'completed', specialRequests: 'Extra firewood if available.' },
    { listing: mumbaiLoft, guest: liam, checkIn: offsetDays(-22), checkOut: offsetDays(-19), guests: 2, status: 'completed', specialRequests: 'Working remotely during the stay.' },
    { listing: kyotoMachiya, guest: elena, checkIn: offsetDays(-60), checkOut: offsetDays(-55), guests: 2, status: 'completed', specialRequests: '' },
    // Completed stay WITHOUT review yet — ready for demo review submission by guest@staynest.demo!
    { listing: udaipurSuite, guest: elena, checkIn: offsetDays(-10), checkOut: offsetDays(-7), guests: 2, status: 'completed', specialRequests: 'Would love a local chai recommendation.' },
    // Upcoming active bookings (demonstrate disabled booked dates & conflict prevention)
    { listing: goaVilla, guest: elena, checkIn: offsetDays(7), checkOut: offsetDays(11), guests: 3, status: 'confirmed', specialRequests: 'Celebrating a birthday weekend.' },
    { listing: manaliCabin, guest: liam, checkIn: offsetDays(14), checkOut: offsetDays(18), guests: 2, status: 'confirmed', specialRequests: '' },
    { listing: amalfiVilla, guest: elena, checkIn: offsetDays(21), checkOut: offsetDays(25), guests: 4, status: 'confirmed', specialRequests: 'Airport transfer tips appreciated.' },
  ];

  const createdBookings = await Booking.insertMany(
    bookingDefinitions.map((def) => ({
      listing: def.listing._id,
      guest: def.guest._id,
      host: def.listing.host,
      checkIn: def.checkIn,
      checkOut: def.checkOut,
      guests: def.guests,
      status: def.status,
      specialRequests: def.specialRequests,
      ...buildBookingTotals(def.listing, def.checkIn, def.checkOut),
    }))
  );

  await Review.insertMany([
    {
      listing: goaVilla._id,
      booking: createdBookings[0]._id,
      guest: elena._id,
      rating: 5,
      ratings: { cleanliness: 5, accuracy: 5, communication: 5, location: 5, value: 5 },
      comment: 'Even more breathtaking in person than in photos. The cliffside sunsets and serene plunge pool made it impossible to leave.',
    },
    {
      listing: goaVilla._id,
      booking: createdBookings[1]._id,
      guest: liam._id,
      rating: 4.8,
      ratings: { cleanliness: 5, accuracy: 5, communication: 5, location: 5, value: 4 },
      comment: 'Super attentive host and an unforgettable coastal layout. Everything was spotless and the trail to the beach is a five-minute walk.',
    },
    {
      listing: manaliCabin._id,
      booking: createdBookings[2]._id,
      guest: elena._id,
      rating: 4.9,
      ratings: { cleanliness: 5, accuracy: 5, communication: 5, location: 5, value: 4.5 },
      comment: 'Coziest pine cabin we have ever stayed in. Waking up to misty valley views with hot coffee by the fireplace was magic.',
    },
    {
      listing: mumbaiLoft._id,
      booking: createdBookings[3]._id,
      guest: liam._id,
      rating: 4.7,
      ratings: { cleanliness: 5, accuracy: 4.5, communication: 5, location: 5, value: 4 },
      comment: 'Brilliant natural light and fast Wi-Fi for remote work. Bandra cafes and bakeries are right downstairs.',
    },
    {
      listing: kyotoMachiya._id,
      booking: createdBookings[4]._id,
      guest: elena._id,
      rating: 5,
      ratings: { cleanliness: 5, accuracy: 5, communication: 5, location: 5, value: 5 },
      comment: 'Thoughtful architectural details everywhere, quiet moss garden outside the bath, and seamless self check-in instructions.',
    },
  ]);

  await Promise.all(
    [goaVilla._id, manaliCabin._id, mumbaiLoft._id, kyotoMachiya._id].map((id) =>
      recalculateListingRatings(id)
    )
  );

  // Add two initial wishlist items for demo guest
  await User.findByIdAndUpdate(elena._id, {
    $set: { wishlist: [amalfiVilla._id, kyotoMachiya._id] },
  });

  console.info('Seed completed successfully!');
  console.info(`Seeded ${createdListings.length} listings, ${createdBookings.length} bookings, and 5 reviews.`);
  console.info('Demo Host  -> host@staynest.demo / Demo@1234');
  console.info('Demo Guest -> guest@staynest.demo / Demo@1234');

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
