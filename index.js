const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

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

const generateAccuracyChartUrl = async (corrections, total) => {
    const chartConfig = {
      type: 'pie',
      data: {
        labels: ['Corrected', 'Uncorrected'],
        datasets: [{
          data: [corrections, total - corrections],
          backgroundColor: ['#36A2EB', '#FF6384']
        }]
      }
    };
    return `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartConfig))}`;
  };
  
  // 📊 Generate Bar Chart (Full Report)
  const generateReportChartUrl = async (report) => {
    const chartConfig = {
      type: 'bar',
      data: {
        labels: ['Total Passengers', 'Original Professions', 'Corrected Professions', 'Corrections Made'],
        datasets: [{
          label: 'Report Metrics',
          data: [
            report.totalPassengers,
            report.originalProfessions,
            report.correctedProfessions,
            report.correctionsMade
          ],
          backgroundColor: ['#5E60CE', '#6A4C93', '#70A288', '#E07A5F']
        }]
      },
      options: {
        title: { display: true, text: 'Clustering Report Overview' }
      }
    };
    return `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(chartConfig))}`;
  };
  
  // ✅ Updated /allocate-seats Route
  app.post('/allocate-seats', async (req, res) => {
    const passengers = req.body;
  
    if (!Array.isArray(passengers)) {
      return res.status(400).json({ error: 'Input must be an array of passengers.' });
    }
  
    try {
      const processed = processPassengers(passengers);
  
      const accuracyChartUrl = await generateAccuracyChartUrl(
        processed.report.correctionsMade,
        processed.report.totalPassengers
      );
  
      const reportChartUrl = await generateReportChartUrl(processed.report);
  console.log({
    ...processed,
    accuracyChartUrl,
    reportChartUrl
  })
      res.json({
        ...processed,
        accuracyChartUrl,
        reportChartUrl
      });
  
    } catch (err) {
      res.status(500).json({ error: 'Something went wrong.', details: err.message });
    }
  });
  

app.listen(PORT, () => {
  console.log(`🚆 Server running at http://localhost:${PORT}`);
});
