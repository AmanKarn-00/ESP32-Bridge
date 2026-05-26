const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

const HEALTHY_USER_ID = '5IMhsn84xQdDWTQYsPyN2h65Wkz1';  // change this to real UID if needed

function randomBetween(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 10) / 10;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

function generateHeartRateReadings(date, avgBPM) {
  const readings = [];
  const slots = [
    { h: 7,  m: 15 }, { h: 7,  m: 30 }, { h: 8,  m: 0  },
    { h: 8,  m: 45 }, { h: 9,  m: 30 }, { h: 10, m: 0  },
    { h: 11, m: 15 }, { h: 12, m: 0  }, { h: 13, m: 30 },
    { h: 14, m: 0  }, { h: 15, m: 30 }, { h: 16, m: 0  },
    { h: 17, m: 30 }, { h: 18, m: 0  }, { h: 19, m: 30 },
    { h: 20, m: 0  }, { h: 21, m: 0  }, { h: 22, m: 0  },
  ];
  slots.forEach(slot => {
    const d = new Date(date);
    d.setHours(slot.h, slot.m, 0, 0);
    readings.push({
      bpm: randomInt(avgBPM - 8, avgBPM + 8),
      timestamp: d.toISOString(),
    });
  });
  return readings;
}

function generateSpo2Readings(date, avgSpo2) {
  const readings = [];
  const slots = [
    { h: 7,  m: 0  }, { h: 8,  m: 0  }, { h: 9,  m: 0  },
    { h: 10, m: 0  }, { h: 11, m: 0  }, { h: 12, m: 0  },
    { h: 13, m: 0  }, { h: 14, m: 0  }, { h: 15, m: 0  },
    { h: 16, m: 0  }, { h: 17, m: 0  }, { h: 18, m: 0  },
    { h: 19, m: 0  }, { h: 20, m: 0  }, { h: 21, m: 0  },
    { h: 22, m: 0  }, { h: 23, m: 0  },
  ];
  slots.forEach(slot => {
    const d = new Date(date);
    d.setHours(slot.h, slot.m, 0, 0);
    readings.push({
      percentage: randomInt(avgSpo2 - 1, avgSpo2 + 1),
      timestamp: d.toISOString(),
    });
  });
  return readings;
}

async function generateHealthData() {
  console.log('Generating 30 days of healthy person health data...\n');
  const today = new Date();

  for (let i = 29; i >= 0; i--) {
    const date    = addDays(today, -i);
    const dateStr = formatDate(date);

    // Healthy metrics — consistent and stable
    const avgHR     = randomInt(58, 72);       // normal resting HR
    const avgSpo2   = randomInt(97, 99);       // excellent oxygen
    const steps     = randomInt(8000, 14000);  // active lifestyle
    const calories  = randomInt(400, 700);     // healthy burn
    const sleepMins = randomInt(420, 510);     // 7-8.5 hours

    const heartRateReadings = generateHeartRateReadings(date, avgHR);
    const spo2Readings      = generateSpo2Readings(date, avgSpo2);

    const sleepStart = new Date(date);
    sleepStart.setHours(22, 30, 0, 0);
    const sleepEnd = new Date(sleepStart.getTime() + sleepMins * 60000);

    const syncedAt = new Date(date);
    syncedAt.setHours(19, randomInt(0, 59), randomInt(0, 59));

    const data = {
      date: dateStr,
      steps,
      calories_kcal: calories,
      avg_heart_rate: avgHR,
      max_heart_rate: avgHR + randomInt(20, 40),  // elevated during exercise
      min_heart_rate: avgHR - randomInt(5, 12),   // low during rest
      avg_spo2: avgSpo2,
      total_sleep_minutes: sleepMins,
      heart_rate_readings: heartRateReadings,
      spo2_readings: spo2Readings,
      sleep_sessions: [],
      location: {
        accuracy: 100,
        address: {
          city: 'Unknown',
          country: '',
          district: '',
          full: '',
        },
        latitude: 27.6194776,
        longitude: 85.5372415,
        timestamp: syncedAt.toISOString(),
      },
      synced_at: syncedAt.toISOString(),
    };

    await db.collection('users')
      .doc(HEALTHY_USER_ID)
      .collection('health_data')
      .doc(dateStr)
      .set(data);

    console.log(`✅ ${dateStr} | HR: ${avgHR} BPM | SpO2: ${avgSpo2}% | Steps: ${steps} | Sleep: ${sleepMins} min`);
  }

  console.log('\n🎉 Done! 30 days of healthy data generated.');
  console.log(`User ID: ${HEALTHY_USER_ID}`);
  process.exit(0);
}

generateHealthData().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});