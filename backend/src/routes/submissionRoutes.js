const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { getMyResults } = require('../controllers/resultController');

const router = express.Router();

router.use(authenticate);
router.get('/my', authorize('student'), getMyResults);

module.exports = router;
