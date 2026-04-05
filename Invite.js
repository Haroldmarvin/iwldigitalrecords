const mongoose = require('mongoose');
const crypto   = require('crypto');

const InviteSchema = new mongoose.Schema({
  email: {
    type:     String,
    required: true,
    lowercase: true,
    trim:     true,
  },
  jobTitle: {
    type:    String,
    default: '',
    trim:    true,
  },
  token: {
    type:     String,
    required: true,
    unique:   true,
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref:  'User',
    required: true,
  },
  invitedByName: {
    type: String,
    required: true,
  },
  status: {
    type:    String,
    enum:    ['pending', 'accepted', 'expired'],
    default: 'pending',
  },
  expiresAt: {
    type:     Date,
    required: true,
  },
}, { timestamps: true });

// Auto-generate a secure token
InviteSchema.statics.generateToken = function () {
  return crypto.randomBytes(32).toString('hex');
};

// Check if invite is still valid
InviteSchema.methods.isValid = function () {
  return this.status === 'pending' && new Date() < this.expiresAt;
};

module.exports = mongoose.model('Invite', InviteSchema);