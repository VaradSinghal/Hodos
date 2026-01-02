const express = require('express');
const router = express.Router();
const authenticate = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
const {
  createResponse,
  getResponse,
  updateResponse,
  deleteResponse,
  getAllResponses,
  getResponseScore
} = require('../controllers/responseController');

router.post('/', authenticate, authorize('USER', 'ADMIN'), createResponse);
router.get('/:id/score', authenticate, getResponseScore);
router.get('/:id', authenticate, getResponse);
router.put('/:id', authenticate, updateResponse);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteResponse);
router.get('/', authenticate, authorize('ADMIN'), getAllResponses);

module.exports = router;

