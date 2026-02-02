// models/address.js
const { required } = require('joi');
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['normal', 'hospital'],
    required: true
  },
  label: {
    type: String,
    required: true
  },
  // Normal address fields:
  street: {
    type: String,
    required: function() { return this.type === 'normal'; }
  },
  area: {
    type: String,
    required: function() { return this.type === 'normal'; }
  },
  houseNumber: {
    type: Number,
    required: function() { return this.type === 'normal'; }
  },
  landmark: {
    type: String,
    required: function() { return this.type === 'normal'; }
  },
  // Hospital address fields:
  buildingName: {
    type: String,
    required: function() { return this.type === 'hospital'; }
  },
  wardNumber: {
    type: Number,
    required: function() { return this.type === 'hospital'; }
  },
  wardName: {
    type: String,
    required: function() { return this.type === 'hospital'; }
  },
  bedNumber: {
    type: Number,
    required: function() { return this.type === 'hospital'; }
  },
  block: {
    type: String,
    required: function() { return this.type === 'hospital'; }
  },
  floorNumber: {
    type: Number,
    required: function() { return this.type === 'hospital'; }
  }
}, { timestamps: true });

// Custom validators to forbid fields when type mismatches:
addressSchema.pre('validate', function(next) {
  if (this.type === 'normal') {
    // If any hospital-only field is set, error
    const forbiddenHospitalFields = ['buildingName', 'wardNumber', 'wardName', 'bedNumber', 'block', 'floorNumber'];
    for (const field of forbiddenHospitalFields) {
      if (this[field] != null) {
        return next(new Error(`Field "${field}" is not allowed for normal address`));
      }
    }
  } else if (this.type === 'hospital') {
    // If any normal-only field is set, error
    const forbiddenNormalFields = ['street', 'area', 'houseNumber', 'landmark'];
    for (const field of forbiddenNormalFields) {
      if (this[field] != null) {
        return next(new Error(`Field "${field}" is not allowed for hospital address`));
      }
    }
  }
  next();
});

module.exports = mongoose.model('Address', addressSchema);
