const express = require('express');
const PDFDocument = require('pdfkit');
const { Readable } = require('stream');
const { sheets, drive } = require('../../config/googleSheet');

const router = express.Router();

// =====================================================
// Work Order spreadsheet
// =====================================================
const WORK_ORDER_SHEET_ID =
  process.env.WORK_ORDER_SHEET_ID || '1GKKDdb_73kjBRNeFqGP1ixSdAdgUWwrWgRlNO4e4D8Q';

const PROJECT_DATA_SHEET = 'Project Data';
const PAYMENT_SHEET = 'Payment_Schedule_FMS';
const PAY_HEADER_ROW = 6; // A6 header, A7 se data

// Payment_Schedule_FMS column index map
const PCOL = {
  TIMESTAMP: 0,   // A  Timestamp
  UID: 1,         // B  UID
  WORK_NAME: 2,   // C  Work_Name
  STAGE_DESC: 3,  // D  Stage_Description
  PERCENT: 4,     // E  Percentage( %)_Of_Item
  VALUE: 5,       // F  Value_Of_Item
  WORK_STATUS: 6, // G  Work Status
  PROJECT_NAME: 7, // H  Project Name
  // ---- APPROVE REQUIRED (Ashok Sir) ----
  PLANNED_12: 9,  // J  PLANNED_12
  ACTUAL_12: 10,  // K  ACTUAL_12
  STATUS_12: 11,  // L  STATUS_12
  // M  (Time Delay — chhua nahi jaata)
  REMARK_12: 13,  // N  REMARK_12
  // ---- ACCOUNTANT ----
  PLANNED_5: 16,  // Q  Planned_5
  ACTUAL_5: 17,   // R  Actual_5
  STATUS_5: 18,   // S  Status_5
  BASIC: 19,      // T  Basic Amount
  WASTAGE: 20,    // U  Wastage & Miscellaneous Expenses (3%+5%)
  GST: 21,        // V  Total GST(18%)
  TOTAL: 22,      // W  Total Amount
  BILL_NO: 23,    // X  PDF/Bill No.
  BILL_URL: 24,   // Y  PDF/Bill_Url
  REMARK_5: 25,   // Z  REMARK 3
};

const WASTAGE_RATE = 0.08; // 3% + 5%
const GST_RATE = 0.18;

// =====================================================
// Helpers
// =====================================================
const str = (v) => (v ?? '').toString();
const norm = (v) => str(v).trim().toLowerCase().replace(/\s+/g, ' ');
const toNum = (v) => {
  const n = parseFloat(str(v).replace(/[,₹\s]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};
const round2 = (n) => Math.round(n * 100) / 100;

// 0 → A, 25 → Z, 26 → AA
const colLetter = (idx) => {
  let s = '';
  let n = idx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

function getISTTimestamp() {
  const ist = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(ist.getDate())}/${p(ist.getMonth() + 1)}/${ist.getFullYear()} ${p(ist.getHours())}:${p(ist.getMinutes())}:${p(ist.getSeconds())}`;
}

// Basic → Wastage (8%) → GST 18% (Basic + Wastage par) → Total
function calcBill(basic) {
  const b = round2(basic);
  const wastage = round2(b * WASTAGE_RATE);
  const gst = round2((b + wastage) * GST_RATE);
  const total = round2(b + wastage + gst);
  return { basic: b, wastage, gst, total };
}

// ---------- Project Data sheet ----------
// Header row khud dhoondta hai (jis row me "UID" likha ho), kyunki row 1 me total hai
async function readProjectData() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: WORK_ORDER_SHEET_ID,
    range: `'${PROJECT_DATA_SHEET}'!A1:J`, // J = Done status
  });
  const rows = res.data.values || [];

  const headerIdx = rows.findIndex((r) => r.some((c) => norm(c) === 'uid'));
  if (headerIdx < 0) return [];

  const headers = rows[headerIdx].map(norm);
  const find = (...names) => {
    for (const n of names) {
      const i = headers.findIndex((h) => h === n || h.includes(n));
      if (i >= 0) return i;
    }
    return -1;
  };
  const c = {
    workItem: find('work item'),
    uid: find('uid'),
    part: find('part / road / zone', 'part', 'road', 'zone'),
    stage: find('stage description'),
    percent: find('stage %', 'stage'),
    amount: find('basic stage amount', 'amount'),
    projectName: find('project name'),
  };

  return rows
    .slice(headerIdx + 1)
    .map((r, i) => ({
      sheetRow: headerIdx + 2 + i, // Project Data sheet me asli row number (A1 se padha hai)
      workItem: str(r[c.workItem]).trim(),
      uid: str(r[c.uid]).trim(),
      part: c.part >= 0 ? str(r[c.part]).trim() : '',
      stageDescription: str(r[c.stage]).trim(),
      stagePercent: str(r[c.percent]).trim(),
      stageAmount: str(r[c.amount]).trim(),
      projectName: c.projectName >= 0 ? str(r[c.projectName]).trim() : '', // Project Data → I column
      done: norm(r[9]) === 'done', // Project Data → J column
    }))
    .filter((r) => r.uid && r.workItem);
}

// ---------- Payment_Schedule_FMS sheet ----------
async function readPaymentRows() {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: WORK_ORDER_SHEET_ID,
    range: `${PAYMENT_SHEET}!A${PAY_HEADER_ROW}:Z`,
  });
  const rows = (res.data.values || []).slice(1); // header skip
  return rows.map((row, i) => ({ row, sheetRow: PAY_HEADER_ROW + 1 + i }));
}

function mapPaymentRow({ row, sheetRow }, partByUid) {
  const uid = str(row[PCOL.UID]).trim();
  return {
    sheetRow,
    timestamp: str(row[PCOL.TIMESTAMP]),
    uid,
    workName: str(row[PCOL.WORK_NAME]),
    part: partByUid.get(uid) || '',
    stageDescription: str(row[PCOL.STAGE_DESC]),
    percent: str(row[PCOL.PERCENT]),
    value: str(row[PCOL.VALUE]),
    workStatus: str(row[PCOL.WORK_STATUS]),
    projectName: str(row[PCOL.PROJECT_NAME]),
    planned12: str(row[PCOL.PLANNED_12]),
    status12: str(row[PCOL.STATUS_12]),
    remark12: str(row[PCOL.REMARK_12]),
    planned5: str(row[PCOL.PLANNED_5]),
    status5: str(row[PCOL.STATUS_5]),
    basic: str(row[PCOL.BASIC]),
    remark5: str(row[PCOL.REMARK_5]),
  };
}

async function partLookup() {
  const project = await readProjectData();
  return new Map(project.map((p) => [p.uid, p.part]));
}

// G = "Completed" ho tabhi row "Sent" maani jaati hai
const isCompleted = (row) => norm(row[PCOL.WORK_STATUS]) === 'completed';

function findByUid(rows, uid) {
  const u = norm(uid);
  return rows.find(({ row }) => norm(row[PCOL.UID]) === u);
}

// Bill No: Work_Name ka pehla akshar + "-RA-" + number
//   Entrance Gate → E-RA-0001, E-RA-0002 …   Boundary Wall → B-RA-0001 …
// Number usi prefix ke X column ke sabse bade number se +1 (har prefix ka alag counter)
function billPrefix(workName) {
  const m = str(workName).toUpperCase().match(/[A-Z]/);
  return `${m ? m[0] : 'X'}-RA-`;
}
async function nextBillNo(rows, workName) {
  const prefix = billPrefix(workName);
  const re = new RegExp(`^${prefix}(\\d+)$`, 'i');
  const nums = rows
    .map(({ row }) => str(row[PCOL.BILL_NO]).trim().match(re))
    .filter(Boolean)
    .map((m) => parseInt(m[1], 10));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
}

// ---------- PDF (Labour Debit wale PDF jaisa — pdfkit, A4 landscape) ----------
// ─── Helper: Upload PDF ───────────────────────────────────────────────────────
async function uploadPDFToGoogleDrive(pdfBuffer, fileName) {
  const fileStream = new Readable();
  fileStream.push(pdfBuffer);
  fileStream.push(null);

  const response = await drive.files.create({
    resource: {
      name: fileName,
      parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
    },
    media: { mimeType: 'application/pdf', body: fileStream },
    fields: 'id, webViewLink',
    supportsAllDrives: true,
  });

  await drive.permissions.create({
    fileId: response.data.id,
    requestBody: { role: 'reader', type: 'anyone' },
    supportsAllDrives: true,
  });

  return `https://drive.google.com/file/d/${response.data.id}/view?usp=sharing`;
}

// ─── Helper: Generate PDF (VRN INC — A4 portrait) ────────────────────────────
const COMPANY_NAME = 'VRN INC';

// d = { billNo, date, workName, items: [{uid, part, stageDescription, percent, value}], basic, wastage, gst, total }
function generateWorkOrderBillPDF(d) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });

    const buffers = [];
    doc.on('data', chunk => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    const margin = 50;
    const width  = doc.page.width - margin * 2;
    const bottom = doc.page.height - 60;

    // pdfkit ke default font me ₹ / Hindi nahi chalte — saaf text
    const clean = (val) => (val ?? '').toString().trim().replace(/[^\x20-\x7E]/g, '') || '-';
    const money = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // ─── Header band ──────────────────────────────────────────────────────
    const drawHeader = () => {
      doc.rect(0, 0, doc.page.width, 90).fill('#0f766e');
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(24)
        .text(COMPANY_NAME, margin, 26, { width, align: 'left' });
      doc.font('Helvetica').fontSize(10)
        .text('Work Order Payment Bill', margin, 56, { width, align: 'left' });
      doc.font('Helvetica-Bold').fontSize(11)
        .text(`Bill No: ${clean(d.billNo)}`, margin, 30, { width, align: 'right' })
        .font('Helvetica').fontSize(10)
        .text(`Date: ${clean(d.date)}`, margin, 50, { width, align: 'right' });
      doc.fillColor('#000000');
      doc.y = 110;
    };
    drawHeader();

    const section = (title) => {
      doc.moveDown(0.6);
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f766e').text(title, margin);
      doc.moveTo(margin, doc.y + 2).lineTo(margin + width, doc.y + 2).lineWidth(1).strokeColor('#0f766e').stroke();
      doc.fillColor('#000000');
      doc.moveDown(0.5);
    };

    doc.font('Helvetica-Bold').fontSize(11).fillColor('#334155').text('Work Name : ', margin, doc.y, { continued: true })
      .font('Helvetica').fillColor('#0f172a').text(clean(d.workName));
    doc.font('Helvetica-Bold').fillColor('#334155').text('Total UID : ', { continued: true })
      .font('Helvetica').fillColor('#0f172a').text(String(d.items.length));

    // ─── Items table ──────────────────────────────────────────────────────
    section('Work Details');
    const cols = [
      { label: 'Sr.',                width: 28,  align: 'center' },
      { label: 'UID',                width: 62,  align: 'left'   },
      { label: 'Part / Road / Zone', width: 110, align: 'left'   },
      { label: 'Stage Description',  width: 165, align: 'left'   },
      { label: 'Stage %',            width: 50,  align: 'right'  },
      { label: 'Value Of Item',      width: width - 415, align: 'right' },
    ];
    const drawHead = () => {
      let x = margin; const y = doc.y; const h = 22;
      doc.rect(margin, y, width, h).fill('#0f766e');
      cols.forEach((c) => {
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8.5)
          .text(c.label, x + 4, y + 7, { width: c.width - 8, align: c.align, lineBreak: false });
        x += c.width;
      });
      doc.fillColor('#000000');
      doc.y = y + h;
    };
    drawHead();

    d.items.forEach((it, i) => {
      const cells = [String(i + 1), clean(it.uid), it.part ? clean(it.part) : '-', clean(it.stageDescription), clean(it.percent), clean(it.value)];
      doc.font('Helvetica').fontSize(9);
      const h = Math.max(20, ...cells.map((c, j) => doc.heightOfString(c, { width: cols[j].width - 8 }) + 10));
      if (doc.y + h > bottom - 140) { doc.addPage(); drawHeader(); drawHead(); }
      const y = doc.y;
      if (i % 2) doc.rect(margin, y, width, h).fill('#f0fdfa');
      doc.rect(margin, y, width, h).lineWidth(0.5).strokeColor('#cbd5e1').stroke();
      let x = margin;
      cells.forEach((c, j) => {
        doc.fillColor('#0f172a').font('Helvetica').fontSize(9)
          .text(c, x + 4, y + 5, { width: cols[j].width - 8, align: cols[j].align });
        x += cols[j].width;
      });
      doc.y = y + h;
    });

    // ─── Amount summary ───────────────────────────────────────────────────
    if (doc.y > bottom - 150) { doc.addPage(); drawHeader(); }
    section('Amount Details');
    const boxW = 300; const boxX = margin + width - boxW;
    const sumRow = (label, value, isTotal) => {
      const y = doc.y; const h = isTotal ? 26 : 22;
      if (isTotal) doc.rect(boxX, y, boxW, h).fill('#ccfbf1');
      doc.rect(boxX, y, boxW, h).lineWidth(0.5).strokeColor('#cbd5e1').stroke();
      doc.fillColor('#334155').font(isTotal ? 'Helvetica-Bold' : 'Helvetica').fontSize(isTotal ? 11 : 9.5)
        .text(label, boxX + 8, y + (isTotal ? 8 : 6), { width: boxW * 0.6 - 8, lineBreak: false });
      doc.fillColor('#0f172a').font('Helvetica-Bold')
        .text(`Rs. ${money(value)}`, boxX + boxW * 0.55, y + (isTotal ? 8 : 6), { width: boxW * 0.45 - 8, align: 'right', lineBreak: false });
      doc.fillColor('#000000');
      doc.y = y + h;
    };
    sumRow('Basic Amount', d.basic);
    sumRow('Wastage & Misc. Expenses (3% + 5%)', d.wastage);
    sumRow('Total GST (18%)', d.gst);
    sumRow('TOTAL AMOUNT', d.total, true);

    // ─── Signatures ───────────────────────────────────────────────────────
    const sigY = Math.min(Math.max(doc.y + 70, 640), bottom - 20);
    doc.font('Helvetica').fontSize(10).fillColor('#334155');
    doc.moveTo(margin, sigY).lineTo(margin + 160, sigY).lineWidth(0.5).strokeColor('#94a3b8').stroke();
    doc.moveTo(margin + width - 160, sigY).lineTo(margin + width, sigY).stroke();
    doc.text('Prepared By (Accountant)', margin, sigY + 6, { width: 160, align: 'center' });
    doc.text('Authorised Signatory', margin + width - 160, sigY + 6, { width: 160, align: 'center' });

    // ─── Footer (har page) ────────────────────────────────────────────────
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0; // footer ki wajah se khali naya page na bane
      doc.font('Helvetica-Oblique').fontSize(8).fillColor('#94a3b8')
        .text(`${COMPANY_NAME} | ${clean(d.billNo)} | Page ${i + 1} of ${range.count}`,
          margin, doc.page.height - 40, { width, align: 'center', lineBreak: false });
    }
    doc.fillColor('#000000');

    doc.end();
  });
}

// =====================================================
// 1) REQUIREMENT RECEIVED (Mohit)
// =====================================================

// Project Data ki saari rows + kaun se UID pehle se bheje ja chuke hain
// ALL STAGES: Project Data ki saari rows; J = Done → Completed, baaki Pending
router.get('/work-order/all-stages', async (req, res) => {
  try {
    const rows = await readProjectData();
    const data = rows.map(({ sheetRow, done, ...r }) => ({ ...r, status: done ? 'Completed' : 'Pending' }));
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    console.error('GET /work-order/all-stages:', error.message);
    res.status(500).json({ success: false, error: 'All Stages load nahi hue' });
  }
});

router.get('/work-order/project-data', async (req, res) => {
  try {
    const [rows, payRows] = await Promise.all([readProjectData(), readPaymentRows()]);
    // Sent = Payment_Schedule_FMS me UID hai aur G (Work Status) = Completed
    const sentUids = payRows
      .filter(({ row }) => isCompleted(row))
      .map(({ row }) => str(row[PCOL.UID]).trim())
      .filter(Boolean);
    // J me "Done" wali rows frontend pe nahi dikhengi
    res.json({ success: true, rows: rows.filter((r) => !r.done), sentUids });
  } catch (error) {
    console.error('GET /work-order/project-data:', error.message);
    res.status(500).json({ success: false, error: 'Project Data load nahi hua' });
  }
});

// Ek UID ko Payment_Schedule_FMS me bhejo (A–F, A7 se)
router.post('/work-order/requirement-received', async (req, res) => {
  try {
    const { uid } = req.body || {};
    if (!str(uid).trim()) {
      return res.status(400).json({ success: false, error: 'UID required hai' });
    }

    const [project, payRows] = await Promise.all([readProjectData(), readPaymentRows()]);

    // Data client se nahi, sheet se lo
    const item = project.find((p) => norm(p.uid) === norm(uid));
    if (!item) {
      return res.status(404).json({ success: false, error: 'Project Data me yeh UID nahi mila' });
    }
    const existing = findByUid(payRows, uid);
    if (item.done || (existing && isCompleted(existing.row))) {
      return res.status(409).json({ success: false, error: `${item.uid} pehle hi bheja ja chuka hai` });
    }

    // Agli khali row: column B ki aakhri bhari row ke baad
    let lastFilled = -1;
    payRows.forEach(({ row }, i) => {
      if (str(row[PCOL.UID]).trim()) lastFilled = i;
    });
    // UID pehle se hai par G Completed nahi → usi row ko dobara likho (nayi row nahi)
    const targetRow = existing ? existing.sheetRow : PAY_HEADER_ROW + 1 + (lastFilled + 1);
    const timestamp = getISTTimestamp();

    // Payment_Schedule_FMS: A–H (G = Work Status → Completed, H = Project Name); aage ke formula safe rehte hain
    // (Project Data ka J = Done yahan nahi — Accountant step me S = Done hone par jaata hai)
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: WORK_ORDER_SHEET_ID,
      resource: {
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `${PAYMENT_SHEET}!A${targetRow}:H${targetRow}`,
            values: [[
              timestamp,             // A Timestamp
              item.uid,              // B UID
              item.workItem,         // C Work_Name
              item.stageDescription, // D Stage_Description
              item.stagePercent,     // E Percentage( %)_Of_Item
              item.stageAmount,      // F Value_Of_Item
              'Completed',           // G Work Status
              item.projectName,      // H Project Name (Project Data → I)
            ]],
          },
        ],
      },
    });

    res.json({ success: true, message: `${item.uid} bhej diya`, data: { ...item, timestamp, sheetRow: targetRow } });
  } catch (error) {
    console.error('POST /work-order/requirement-received:', error.message);
    res.status(500).json({ success: false, error: 'Save nahi hua' });
  }
});

// =====================================================
// 2) APPROVE REQUIRED (Ashok Sir)
// J (PLANNED_12) bhara + K (ACTUAL_12) khali → dikhega
// =====================================================
router.get('/work-order/approve-required', async (req, res) => {
  try {
    const [payRows, partByUid] = await Promise.all([readPaymentRows(), partLookup()]);
    const data = payRows
      .filter(({ row }) =>
        str(row[PCOL.UID]).trim() &&
        str(row[PCOL.PLANNED_12]).trim() &&
        !str(row[PCOL.ACTUAL_12]).trim())
      .map((r) => mapPaymentRow(r, partByUid));
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    console.error('GET /work-order/approve-required:', error.message);
    res.status(500).json({ success: false, error: 'Data load nahi hua' });
  }
});

// Done → K = time, L = Done, N = remark (row list se hat jaati hai)
// Hold → L = Hold, N = remark (K khali, row list me rehti hai)
router.post('/work-order/approve-required', async (req, res) => {
  try {
    const { uid, status, remark } = req.body || {};
    if (!str(uid).trim()) return res.status(400).json({ success: false, error: 'UID required hai' });
    if (!['Done', 'Hold'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Status Done ya Hold hona chahiye' });
    }

    const payRows = await readPaymentRows();
    const target = findByUid(payRows, uid);
    if (!target) return res.status(404).json({ success: false, error: 'UID nahi mila' });
    if (str(target.row[PCOL.ACTUAL_12]).trim()) {
      return res.status(409).json({ success: false, error: 'Yeh pehle hi Done ho chuka hai' });
    }

    const r = target.sheetRow;
    const actual = getISTTimestamp();
    const data = [];
    if (status === 'Done') {
      data.push({ range: `${PAYMENT_SHEET}!${colLetter(PCOL.ACTUAL_12)}${r}:${colLetter(PCOL.STATUS_12)}${r}`, values: [[actual, status]] });
    } else {
      data.push({ range: `${PAYMENT_SHEET}!${colLetter(PCOL.STATUS_12)}${r}`, values: [[status]] });
    }
    data.push({ range: `${PAYMENT_SHEET}!${colLetter(PCOL.REMARK_12)}${r}`, values: [[str(remark).trim()]] });

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: WORK_ORDER_SHEET_ID,
      resource: { valueInputOption: 'USER_ENTERED', data },
    });

    res.json({ success: true, message: `${uid} → ${status}`, data: { uid, status, actual12: status === 'Done' ? actual : '' } });
  } catch (error) {
    console.error('POST /work-order/approve-required:', error.message);
    res.status(500).json({ success: false, error: 'Save nahi hua' });
  }
});

// =====================================================
// 3) ACCOUNTANT
// Q (Planned_5) bhara + R (Actual_5) khali → dikhega
// =====================================================
router.get('/work-order/accountant', async (req, res) => {
  try {
    const [payRows, partByUid] = await Promise.all([readPaymentRows(), partLookup()]);
    const data = payRows
      .filter(({ row }) =>
        str(row[PCOL.UID]).trim() &&
        str(row[PCOL.PLANNED_5]).trim() &&
        !str(row[PCOL.ACTUAL_5]).trim())
      .map((r) => mapPaymentRow(r, partByUid));
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    console.error('GET /work-order/accountant:', error.message);
    res.status(500).json({ success: false, error: 'Data load nahi hua' });
  }
});

// Done → R time, S..W amounts, X Bill No, Y PDF link, Z remark (PDF banta hai)
// Hold → S..W amounts, Z remark (R khali, PDF nahi)
// Bane hue bills (X me Bill No) — ek Bill No = ek entry, naya sabse upar
router.get('/work-order/accountant/bills', async (req, res) => {
  try {
    const payRows = await readPaymentRows();
    const map = new Map();
    payRows.forEach(({ row, sheetRow }) => {
      const billNo = str(row[PCOL.BILL_NO]).trim();
      if (!billNo) return;
      if (!map.has(billNo)) {
        map.set(billNo, {
          billNo,
          workName: str(row[PCOL.WORK_NAME]),
          date: str(row[PCOL.ACTUAL_5]),
          uids: [],
          total: '',
          pdfUrl: '',
          lastRow: 0,
        });
      }
      const b = map.get(billNo);
      b.uids.push(str(row[PCOL.UID]).trim());
      if (!b.pdfUrl) b.pdfUrl = str(row[PCOL.BILL_URL]).trim();
      const total = str(row[PCOL.TOTAL]).trim();
      if (total && total !== '-') b.total = total; // amount aakhri row me hota hai
      b.lastRow = Math.max(b.lastRow, sheetRow);
    });
    const data = [...map.values()].sort((x, y) => y.lastRow - x.lastRow);
    res.json({ success: true, data, total: data.length });
  } catch (error) {
    console.error('GET /work-order/accountant/bills:', error.message);
    res.status(500).json({ success: false, error: 'Bills load nahi hue' });
  }
});

// Body: { uids: ['ENT001','ENT002',...], basicAmount, remark }
// - Sab UID ek hi Work_Name ke hone chahiye
// - Sab rows: R = time, S = Done, X = Bill No, Y = PDF Url (sab me same)
// - Upar ki rows: T,U,V,W = "-"   ·   Aakhri row: T,U,V,W = amounts + Z = Remark
// - Har UID ki Project Data row me J = Done
router.post('/work-order/accountant', async (req, res) => {
  try {
    const { uids, basicAmount, remark } = req.body || {};
    const list = [...new Set((Array.isArray(uids) ? uids : []).map((u) => str(u).trim()).filter(Boolean))];
    if (!list.length) return res.status(400).json({ success: false, error: 'Kam se kam ek UID select karo' });

    const basicNum = toNum(basicAmount);
    if (!(basicNum > 0)) {
      return res.status(400).json({ success: false, error: 'Basic Amount valid number hona chahiye' });
    }

    const [payRows, projectRows] = await Promise.all([readPaymentRows(), readProjectData()]);
    const partByUid = new Map(projectRows.map((p) => [p.uid, p.part]));

    const targets = [];
    for (const u of list) {
      const t = findByUid(payRows, u);
      if (!t) return res.status(404).json({ success: false, error: `${u} nahi mila` });
      if (!str(t.row[PCOL.PLANNED_5]).trim()) {
        return res.status(400).json({ success: false, error: `${u} abhi Accountant step pe nahi aaya` });
      }
      if (str(t.row[PCOL.ACTUAL_5]).trim()) {
        return res.status(409).json({ success: false, error: `${u} pehle hi Done ho chuka hai` });
      }
      targets.push(t);
    }

    const workNames = [...new Set(targets.map((t) => norm(t.row[PCOL.WORK_NAME])))];
    if (workNames.length !== 1) {
      return res.status(400).json({ success: false, error: 'Ek baar me sirf ek hi Work Name ke UID select karo' });
    }

    targets.sort((x, y) => x.sheetRow - y.sheetRow); // sheet ke order me; aakhri row me amount
    const items = targets.map((t) => mapPaymentRow(t, partByUid));
    const workName = items[0].workName;

    const amt = calcBill(basicNum);
    const remarkText = str(remark).trim();
    const billNo = await nextBillNo(payRows, workName);
    const actual = getISTTimestamp();
    const status = 'Done';
    const L = colLetter;

    let pdfUrl = '';
    try {
      const pdf = await generateWorkOrderBillPDF({
        billNo,
        date: actual.split(' ')[0],
        workName,
        items,
        ...amt,
      });
      pdfUrl = await uploadPDFToGoogleDrive(pdf, `${billNo}_${workName.replace(/[^\w-]+/g, '_')}_Work_Order_Bill.pdf`);
    } catch (err) {
      console.error('[PDF ERROR]', err.message);
      // PDF na bane to sheet me kuch mat likho
      return res.status(500).json({ success: false, error: 'PDF banane/upload me dikkat aayi, kuch save nahi hua' });
    }

    const data = targets.map((t, i) => {
      const isLast = i === targets.length - 1;
      return {
        range: `${PAYMENT_SHEET}!${L(PCOL.ACTUAL_5)}${t.sheetRow}:${L(PCOL.REMARK_5)}${t.sheetRow}`,
        values: [[
          actual,                       // R Actual_5
          status,                       // S Status_5
          isLast ? amt.basic : '-',     // T Basic Amount
          isLast ? amt.wastage : '-',   // U Wastage & Misc (3%+5%)
          isLast ? amt.gst : '-',       // V Total GST (18%)
          isLast ? amt.total : '-',     // W Total Amount
          billNo,                       // X PDF/Bill No.
          pdfUrl,                       // Y PDF/Bill_Url
          isLast ? remarkText : '',     // Z REMARK 3
        ]],
      };
    });

    // S = Done → Project Data me har UID ki row me J = Done
    // (uske baad yeh UID Requirement Received me dikhegi hi nahi)
    for (const it of items) {
      const p = projectRows.find((r) => norm(r.uid) === norm(it.uid));
      if (p) data.push({ range: `'${PROJECT_DATA_SHEET}'!J${p.sheetRow}`, values: [['Done']] });
      else console.warn(`[WORK ORDER] Project Data me ${it.uid} nahi mila, J = Done nahi likha`);
    }

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: WORK_ORDER_SHEET_ID,
      resource: { valueInputOption: 'USER_ENTERED', data },
    });

    res.json({
      success: true,
      message: `${items.length} UID → Done (${billNo})`,
      data: { uids: items.map((it) => it.uid), workName, status, billNo, pdfUrl, actual5: actual, ...amt },
    });
  } catch (error) {
    console.error('POST /work-order/accountant:', error.message);
    res.status(500).json({ success: false, error: 'Save nahi hua' });
  }
});

// Test ke liye export (route par asar nahi)
router._internal = { calcBill, billPrefix, generateWorkOrderBillPDF, readProjectData, readPaymentRows, colLetter, nextBillNo };

module.exports = router;
