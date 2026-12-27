const mongoose = require('mongoose');

const LISTING_CATEGORIES = [
  'Beachfront',
  'Cabins',
  'City',
  'Mountain',
  'Lakefront',
  'Luxury',
  'Countryside',
  'Tropical',
  'Tiny homes',
  'Design',
];

const PROPERTY_TYPES = [
  'Entire home',
  'Apartment',
  'Villa',
  'Cabin',
  'Loft',
  'Cottage',
  'Studio',
  'Private room',
];

const ALLOWED_AMENITIES = [
  'Wi-Fi',
  'Kitchen',
  'Air conditioning',
  'Heating',
  'Washer',
  'Dryer',
  'Free parking',
  'Pool',
  'Hot tub',
  'Dedicated workspace',
  'TV',
  'Hair dryer',
  'Iron',
  'Self check-in',
  'Smoke alarm',
  'First aid kit',
  'Fireplace',
  'Patio or balcony',
  'BBQ grill',
  'Gym',
  'Pets allowed',
  'EV charger',
  'Beach access',
  'Mountain view',
];

const ratingBreakdownSchema = new mongoose.Schema(
  {
    cleanliness: { type: Number, default: 0 },
    accuracy: { type: Number, default: 0 },
    communication: { type: Number, default: 0 },
    location: { type: Number, default: 0 },
    value: { type: Number, default: 0 },
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      enum: LISTING_CATEGORIES,
      required: true,
      index: true,
    },
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      default: 'Entire home',
    },
    pricePerNight: {
      type: Number,
      required: true,
      min: [1, 'Price must be at least 1'],
      max: [1000000, 'Price cannot exceed 1000000'],
      index: true,
    },
    cleaningFee: {
      type: Number,
      default: 0,
      min: 0,
      max: 100000,
    },
    maxGuests: {
      type: Number,
      required: true,
      min: 1,
      max: 32,
    },
    bedrooms: {
      type: Number,
      default: 1,
      min: 0,
      max: 50,
    },
    beds: {
      type: Number,
      default: 1,
      min: 1,
      max: 50,
    },
    bathrooms: {
      type: Number,
      default: 1,
      min: 0.5,
      max: 50,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    state: {
      type: String,
      default: '',
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    lat: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },
    lng: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    amenities: {
      type: [String],
      default: [],
    },
    houseRules: {
      type: [String],
      default: ['No smoking', 'No parties or events', 'Check-in after 3:00 PM'],
    },
    images: {
      type: [String],
      required: true,
      validate: {
        validator: (urls) => Array.isArray(urls) && urls.length >= 1 && urls.length <= 10,
        message: 'Provide between 1 and 10 image URLs',
      },
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    ratingBreakdown: {
      type: ratingBreakdownSchema,
      default: () => ({}),
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

listingSchema.pre('validate', function syncGeoPoint(next) {
  if (typeof this.lat === 'number' && typeof this.lng === 'number') {
    this.location = {
      type: 'Point',
      coordinates: [this.lng, this.lat],
    };
  }
  next();
});

listingSchema.index({ location: '2dsphere' });
listingSchema.index({ city: 1, category: 1, pricePerNight: 1 });
listingSchema.index({ title: 'text', city: 'text', country: 'text', description: 'text' });

const Listing = mongoose.model('Listing', listingSchema);

module.exports = Listing;
module.exports.LISTING_CATEGORIES = LISTING_CATEGORIES;
module.exports.PROPERTY_TYPES = PROPERTY_TYPES;
module.exports.ALLOWED_AMENITIES = ALLOWED_AMENITIES;
