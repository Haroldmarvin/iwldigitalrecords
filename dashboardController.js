const File = require('../models/File');

// @desc   Get dashboard stats
// @route  GET /api/dashboard/stats
const getStats = async (req, res) => {
  try {
    const [total, reports, images, videos, audio, documents, recent] = await Promise.all([
      File.countDocuments(),
      File.countDocuments({ category: 'report' }),
      File.countDocuments({ category: 'image' }),
      File.countDocuments({ category: 'video' }),
      File.countDocuments({ category: 'audio' }),
      File.countDocuments({ category: 'document' }),
      File.find().sort({ createdAt: -1 }).limit(5).select('title uploadedByName date time category')
    ]);

    res.status(200).json({
      success: true,
      stats: { total, reports, images, videos, audio, documents },
      recentActivity: recent
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getStats };