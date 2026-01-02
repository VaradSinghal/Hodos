const mongoose = require('mongoose');

const responseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  profile: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    educationStage: {
      type: String,
      required: true,
      trim: true
    },
    age: {
      type: Number,
      required: true,
      min: 1
    }
  },
  likertAnswers: {
    type: [Number],
    required: true,
    validate: {
      validator: function(arr) {
        return arr.length === 13 && arr.every(val => val >= 1 && val <= 5);
      },
      message: 'likertAnswers must contain exactly 13 numbers between 1 and 5'
    }
  },
  preferences: {
    environment: {
      type: String,
      required: true,
      trim: true
    },
    taskType: {
      type: String,
      required: true,
      trim: true
    }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Response', responseSchema);

