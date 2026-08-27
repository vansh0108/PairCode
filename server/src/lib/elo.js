const K_FACTOR = 20;

function calculateExpectedScore(playerRating, opponentRating) {
  return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
}

function calculateNewRating(playerRating, opponentRating, actualScore) {
  const expectedScore = calculateExpectedScore(playerRating, opponentRating);

  return Math.round(playerRating + K_FACTOR * (actualScore - expectedScore));
}

function calculateEloResult(ratingA, ratingB, scoreA) {
  const scoreB = 1 - scoreA;
  const ratingAfterA = calculateNewRating(ratingA, ratingB, scoreA);
  const ratingAfterB = calculateNewRating(ratingB, ratingA, scoreB);

  return {
    playerARatingBefore: ratingA,
    playerBRatingBefore: ratingB,
    playerARatingAfter: ratingAfterA,
    playerBRatingAfter: ratingAfterB,
    ratingChangeA: ratingAfterA - ratingA,
    ratingChangeB: ratingAfterB - ratingB
  };
}

export { K_FACTOR, calculateEloResult, calculateExpectedScore, calculateNewRating };
