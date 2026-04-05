const express = require('express');
const router = express.Router();

// Placeholder for future dashboard stats
router.get('/stats', (req, res) => {
  res.json({ success: true, count: 0 });
});

module.exports = router;