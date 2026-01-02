const Response = require('../models/Response');
const { calculateScores } = require('../utils/scoring');

const createResponse = async (req, res, next) => {
  try {
    const { profile, likertAnswers, preferences } = req.body;

    if (!profile || !likertAnswers || !preferences) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const response = new Response({
      userId: req.user.userId,
      profile,
      likertAnswers,
      preferences
    });

    await response.save();
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

const getResponse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const response = await Response.findById(id);

    if (!response) {
      return res.status(404).json({ error: 'Response not found' });
    }

    if (req.user.role !== 'ADMIN' && response.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(response);
  } catch (error) {
    next(error);
  }
};

const updateResponse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const response = await Response.findById(id);

    if (!response) {
      return res.status(404).json({ error: 'Response not found' });
    }

    if (req.user.role !== 'ADMIN' && response.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { profile, likertAnswers, preferences } = req.body;
    
    if (profile) response.profile = { ...response.profile, ...profile };
    if (likertAnswers) response.likertAnswers = likertAnswers;
    if (preferences) response.preferences = { ...response.preferences, ...preferences };

    await response.save();
    res.json(response);
  } catch (error) {
    next(error);
  }
};

const deleteResponse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const response = await Response.findByIdAndDelete(id);

    if (!response) {
      return res.status(404).json({ error: 'Response not found' });
    }

    res.json({ message: 'Response deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const getAllResponses = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const responses = await Response.find()
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Response.countDocuments();

    res.json({
      data: responses,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const getResponseScore = async (req, res, next) => {
  try {
    const { id } = req.params;
    const response = await Response.findById(id);

    if (!response) {
      return res.status(404).json({ error: 'Response not found' });
    }

    if (req.user.role !== 'ADMIN' && response.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const scores = calculateScores(response);

    res.json({
      responseId: response._id,
      ...scores
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createResponse,
  getResponse,
  updateResponse,
  deleteResponse,
  getAllResponses,
  getResponseScore
};

