const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const calculateTraitScore = (answers, startIndex, endIndex) => {
  const sum = answers.slice(startIndex, endIndex + 1).reduce((acc, val) => acc + val, 0);
  const maxPossible = (endIndex - startIndex + 1) * 5;
  return Math.round((sum / maxPossible) * 100);
};

const calculateScores = (response) => {
  const { likertAnswers, preferences } = response;

  const traits = {
    analytical: calculateTraitScore(likertAnswers, 0, 3),
    creativity: calculateTraitScore(likertAnswers, 4, 6),
    social: calculateTraitScore(likertAnswers, 7, 9),
    leadership: calculateTraitScore(likertAnswers, 10, 12)
  };

  const taskType = preferences.taskType?.toLowerCase() || '';
  const environment = preferences.environment?.toLowerCase() || '';

  const taskTypeBoost = taskType === 'technical' ? 20 : taskType === 'creative' ? 5 : 0;
  const environmentBoost = environment === 'people' ? 20 : environment === 'independent' ? -10 : 0;

  const techFit = Math.round(
    clamp((traits.analytical * 0.7) + (taskTypeBoost * 0.3), 0, 100)
  );

  const peopleFit = Math.round(
    clamp((traits.social * 0.7) + (environmentBoost * 0.3), 0, 100)
  );

  const leadershipPotential = traits.leadership;

  const creativeTaskBoost = taskType === 'creative' ? 25 : taskType === 'technical' ? 5 : 0;
  const creativePotential = Math.round(
    clamp((traits.creativity * 0.6) + (creativeTaskBoost * 0.4), 0, 100)
  );

  let careerAlignment = (traits.analytical * 0.25) + 
                        (traits.creativity * 0.20) + 
                        (traits.social * 0.25) + 
                        (traits.leadership * 0.30);

  if (taskType === 'technical' && traits.analytical >= 60) {
    careerAlignment += 10;
  }
  if (taskType === 'creative' && traits.creativity >= 60) {
    careerAlignment += 10;
  }
  if (environment === 'people' && traits.social >= 60) {
    careerAlignment += 10;
  }
  if (environment === 'independent' && traits.social < 40) {
    careerAlignment += 5;
  }

  careerAlignment = Math.round(clamp(careerAlignment, 0, 100));

  const compositeIndices = {
    techFit,
    peopleFit,
    leadershipPotential,
    creativePotential,
    careerAlignment
  };

  return {
    traits,
    compositeIndices
  };
};

module.exports = { calculateScores };

