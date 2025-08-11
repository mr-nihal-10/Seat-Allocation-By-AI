// Levenshtein Distance for fuzzy profession matching
const levenshteinDistance = (a, b) => {
    const dp = Array(a.length + 1)
      .fill(null)
      .map(() => Array(b.length + 1).fill(0));
  
    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
      }
    }
  
    return dp[a.length][b.length];
  };
  
  // Group similar professions together
  const clusterProfessions = (data, threshold = 2) => {
    const professionMap = {};
  
    for (const passenger of data) {
      const p1 = passenger.profession.toLowerCase();
      let found = false;
  
      for (const key in professionMap) {
        if (levenshteinDistance(key, p1) <= threshold) {
          professionMap[key].push(passenger);
          found = true;
          break;
        }
      }
  
      if (!found) {
        professionMap[p1] = [passenger];
      }
    }
  
    return professionMap;
  };
  
  // Generate seat numbers like IRCTC
  const getSeatLabel = (count) => {
    const seatNum = ((count - 1) % 72) + 1;
    const coachNum = Math.floor((count - 1) / 72) + 1;
    return `S${coachNum}-${seatNum}`;
  };
  
  // Main processing logic
  const processPassengers = (passengerData) => {
    const grouped = clusterProfessions(passengerData);
    const result = [];
    let seatCounter = 1;
  
    let correctionCount = 0;
    const originalProfessionsSet = new Set();
    const correctedProfessionsSet = new Set();
  
    for (const professionGroup in grouped) {
      grouped[professionGroup].forEach((passenger) => {
        const originalProfession = passenger.profession.toLowerCase();
        const corrected = professionGroup[0].toUpperCase() + professionGroup.slice(1);
  
        originalProfessionsSet.add(originalProfession);
        correctedProfessionsSet.add(professionGroup);
  
        if (originalProfession !== professionGroup) {
          correctionCount++;
        }
  
        result.push({
          name: passenger.name,
          email: passenger.email,
          originalProfession: passenger.profession,
          correctedProfession: corrected,
          seatNumber: getSeatLabel(seatCounter++)
        });
      });
    }
  
    const total = passengerData.length;
    const accuracy = ((correctionCount / total) * 100).toFixed(2);
  
    return {
      report: {
        totalPassengers: total,
        originalProfessions: originalProfessionsSet.size,
        correctedProfessions: correctedProfessionsSet.size,
        correctionsMade: correctionCount,
        clusteringAccuracy: `${accuracy}%`
      },
      data: result
    };
  };
  