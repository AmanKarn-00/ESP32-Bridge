const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

// ── Firebase Init ──
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});
const db = admin.firestore();

// ── Config ──
const COM_PORT  = 'COM5';        // ← change to your COM port
const BAUD_RATE = 115200;
const DEVICE_ID = 'esp32_sensor_1';

// ── Serial Port ──
const port   = new SerialPort({ path: COM_PORT, baudRate: BAUD_RATE });
const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

// ── Data Buffer ──
let buffer = {
  dust_voltage:  null,
  dust_density:  null,
  dust_label:    null,
  co_raw:        null,
  co_voltage:    null,
  co_rs:         null,
  co_ppm:        null,
  co_digital:    null,
  co_status:     null,
  alert:         false,
};

// ── Parse each line ──
parser.on('data', (line) => {
  line = line.trim();
  if (!line) return;

  // Dust sensor
  const voltMatch  = line.match(/Raw Voltage\s*:\s*([\d.]+)/);
  const dustMatch  = line.match(/Dust Density\s*:\s*([\d.]+)/);
  const labelMatch = line.match(/Air Quality\s*:\s*(.+)/);

  // MQ7 sensor
  const rawMatch    = line.match(/Raw ADC\s*:\s*(\d+)/);
  const coVoltMatch = line.match(/Voltage\s*:\s*([\d.]+)/);
  const rsMatch     = line.match(/Rs\s*:\s*([\d.]+)/);
  const ppmMatch    = line.match(/CO Level\s*:\s*([\d.]+)/);
  const digMatch    = line.match(/Digital Out\s*:\s*(.+)/);
  const statusMatch = line.match(/CO Status\s*:\s*(.+)/);

  if (voltMatch)   buffer.dust_voltage = parseFloat(voltMatch[1]);
  if (dustMatch)   buffer.dust_density = parseFloat(dustMatch[1]);
  if (labelMatch)  buffer.dust_label   = labelMatch[1].trim();
  if (rawMatch)    buffer.co_raw       = parseInt(rawMatch[1]);
  if (coVoltMatch) buffer.co_voltage   = parseFloat(coVoltMatch[1]);
  if (rsMatch)     buffer.co_rs        = parseFloat(rsMatch[1]);
  if (ppmMatch)    buffer.co_ppm       = parseFloat(ppmMatch[1]);
  if (digMatch)    buffer.co_digital   = digMatch[1].trim();
  if (statusMatch) buffer.co_status    = statusMatch[1].trim();

  // Alert detection
  if (line.includes('ALERT')) buffer.alert = true;
  if (line.includes('All OK')) buffer.alert = false;

  // Upload once a full reading is complete
  if (line.includes('All OK') || line.includes('ALERT')) {
    uploadToFirebase({ ...buffer });
    buffer.alert = false;
  }
});

// ── Upload to Firestore ──
async function uploadToFirebase(data) {
  try {
    const now       = new Date();
    const timestamp = now.toISOString();
    const dateStr   = timestamp.split('T')[0];

    const record = {
      ...data,
      timestamp,
      date:       dateStr,
      device_id:  DEVICE_ID,
      updated_at: admin.firestore.FieldValue.serverTimestamp(),
    };

    // Overwrite latest reading
    await db.collection('air_quality')
      .doc(DEVICE_ID)
      .set(record);

    // Append to history
    await db.collection('air_quality_history')
      .doc(DEVICE_ID)
      .collection('readings')
      .add(record);

    console.log(`✅ [${timestamp}] Uploaded`);
    console.log(`   Dust   : ${data.dust_density} ug/m³ — ${data.dust_label}`);
    console.log(`   CO     : ${data.co_ppm} ppm — ${data.co_status}`);
    console.log(`   Alert  : ${data.alert ? '⚠️  YES' : 'No'}`);
    console.log('---');

  } catch (e) {
    console.error('❌ Firebase error:', e.message);
  }
}

// ── Error handling ──
port.on('error', (err) => {
  console.error('❌ Serial port error:', err.message);
});

port.on('open', () => {
  console.log(`✅ Connected on ${COM_PORT} — waiting for data...\n`);
});