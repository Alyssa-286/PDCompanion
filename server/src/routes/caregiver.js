// Caregiver Routes - Manage caregiver-patient relationships
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

// GET /api/caregiver/:id/patients - Get caregiver's patients
router.get('/:id/patients', protect, authorize('caregiver', 'admin'), async (req, res, next) => {
  // TODO: Implement - Get list of patients for this caregiver
  res.json({ status: 'success', message: 'Get patients - TODO' });
});

// POST /api/caregiver/assign - Assign caregiver to patient
router.post('/assign', protect, authorize('admin', 'caregiver'), async (req, res, next) => {
  // TODO: Implement - Create caregiver-patient relationship
  res.json({ status: 'success', message: 'Assign caregiver - TODO' });
});

module.exports = router;
