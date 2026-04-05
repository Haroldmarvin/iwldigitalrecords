const mongoose = require('mongoose');

const FinancialDocSchema = new mongoose.Schema({
  title: {
    type: String, required: true, trim: true
  },
  projectTitle: {
    type: String,
    required: true,
    enum: [
      'undp',
      'tjna',
      'european_union',
      'irish_embassy',
      'conciliation_resources',
      'ned',
      'un_peacebuilding',
      'ohchr',
      'tax_justice_network_africa',
      'other'
    ]
  },
  subCategory: {
    type: String,
    default: '',
    // Only used for UNDP and TJNA
  },
  category: {
    type: String,
    required: true,
    enum: [
      'bank_statement',
      'financial_statement',
      'budget',
      'payment_voucher',
      'receipt_invoice',
      'payroll'
    ]
  },
  period:      { type: String, default: '' },
  description: { type: String, default: '' },
  location:    { type: String, default: '' },
  fileName:    { type: String, required: true },
  fileUrl:     { type: String, required: true },
  fileSize:    { type: Number, default: 0 },
  mimeType:    { type: String, default: '' },
  uploadedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  uploadedByName: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('FinancialDoc', FinancialDocSchema);