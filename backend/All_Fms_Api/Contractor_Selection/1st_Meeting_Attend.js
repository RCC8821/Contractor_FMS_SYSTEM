// const express = require('express');
// const { sheets, drive, workSpredSheetIdContractorSelection } = require('../../config/googleSheet');
// const { Readable } = require('stream');
// const router = express.Router();

// const spreadsheetId = workSpredSheetIdContractorSelection;

// function getISTTimestamp() {
//   const now = new Date();
//   const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
//   const dd = String(ist.getDate()).padStart(2, '0');
//   const mm = String(ist.getMonth() + 1).padStart(2, '0');
//   const yyyy = ist.getFullYear();
//   const hh = String(ist.getHours()).padStart(2, '0');
//   const min = String(ist.getMinutes()).padStart(2, '0');
//   const ss = String(ist.getSeconds()).padStart(2, '0');
//   return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
// }

// async function uploadToGoogleDrive(base64Data, fileName) {
//   if (!base64Data || typeof base64Data !== 'string') return '';
//   const match = base64Data.match(/^data:([a-zA-Z0-9\/\-\+\.]+);base64,(.+)$/);
//   if (!match) return '';

//   try {
//     const buffer = Buffer.from(match[2], 'base64');
//     const fileStream = new Readable();
//     fileStream.push(buffer);
//     fileStream.push(null);

//     const res = await drive.files.create({
//       resource: {
//         name: fileName,
//         parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
//       },
//       media: { mimeType: match[1], body: fileStream },
//       fields: 'id',
//       supportsAllDrives: true,
//     });

//     const fileId = res.data.id;
//     await drive.permissions.create({
//       fileId,
//       requestBody: { role: 'reader', type: 'anyone' },
//       supportsAllDrives: true,
//     });

//     return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
//   } catch (err) {
//     console.error('[DRIVE ERROR]', err.message);
//     return '';
//   }
// }

// // =====================================================
// // GET: AG (Planned_4) filled + AH empty
// // Poora form data return
// // =====================================================
// router.get('/Get_1st_Meeting_Attend', async (req, res) => {
//   try {
//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId: workSpredSheetIdContractorSelection, // ya spreadsheetId — jo aap use kar rahe ho
//       range: 'Contractor_Selection_FMS!A7:AP',
//     });

//     let rows = response.data.values || [];
//     if (rows.length > 0) rows = rows.slice(1); // header skip

//     // A=0 ... AP=41
//     // AG=32 Planned_4 | AH=33 (agar filled → skip)

//     const filteredData = rows
//       .filter((row) => {
//         const uid = (row[1] || '').toString().trim();
//         const planned4 = (row[32] || '').toString().trim(); // AG
//         const ah = (row[33] || '').toString().trim();       // AH

//         if (!uid) return false;
//         if (!planned4) return false; // Planned_4 empty → nahi
//         if (ah !== '') return false; // AH me kuch hai → nahi
//         return true;
//       })
//       .map((row) => ({
//         // ===== A–H Project (form section 1) =====
//         timestamp: (row[0] || '').toString(),
//         uid: (row[1] || '').toString(),
//         projectName: (row[2] || '').toString(),
//         projectLocation: (row[3] || '').toString(),
//         projectType: (row[4] || '').toString(),
//         workCategory: (row[5] || '').toString(),
//         workDescription: (row[6] || '').toString(),
//         remark1: (row[7] || '').toString(),

//         // ===== L–S Contractor (form section 2) =====
//         contractorName: (row[11] || '').toString(),
//         firmName: (row[12] || '').toString(),
//         contractorContact: (row[13] || '').toString(),
//         contractorType: (row[14] || '').toString(),
//         gstCertificate: (row[15] || '').toString(),
//         basicTurnOver: (row[16] || '').toString(),
//         noOfProject: (row[17] || '').toString(),
//         noOfCurrentProject: (row[18] || '').toString(),

//         // ===== V–AA Estimation / Quotation =====
//         estimatedQty: (row[21] || '').toString(),
//         unit: (row[22] || '').toString(),
//         rate: (row[23] || '').toString(),
//         totalValue: (row[24] || '').toString(),
//         quotationNo: (row[25] || '').toString(),
//         quotationPdfUrl: (row[26] || '').toString(),

//         // ===== AB–AD Approval =====
//         actual3: (row[27] || '').toString(),
//         status3: (row[28] || '').toString(),
//         remark3: (row[29] || '').toString(),

//         // ===== AE–AF blanks if any; AG Planned_4 =====
//         // row[30], row[31] agar blank columns hain
//         planned4: (row[32] || '').toString(), // AG
//         // AH must be empty for this list
//         ahCheck: (row[33] || '').toString(),
//       }));

//     res.json({
//       success: true,
//       data: filteredData,
//       total: filteredData.length,
//     });
//   } catch (error) {
//     console.error('GET /Get_1st_Meeting_Attend:', error.message);
//     res.status(500).json({ success: false, error: 'Failed to fetch data' });
//   }
// });
// // =====================================================
// // POST: AI → AP
// // Status_4 | Location_4 | Unit_No._4 | Work_Order_No._4 |
// // Pdf_Url_4 | Work_Order_Basic_Value_4 | (Time Delay blank) | Remark_4
// // =====================================================
// router.post('/Post_1st_Meeting_Attend', async (req, res) => {
//   try {
//     const {
//       uid,
//       status4,
//       location4,
//       unitNo4,
//       workOrderNo4,
//       workOrderBasicValue4,
//       remark4,
//       pdfBase64,
//       pdfFileName,
//     } = req.body;

//     if (!uid) {
//       return res.status(400).json({ success: false, error: 'UID is required' });
//     }
//     if (!status4) {
//       return res.status(400).json({ success: false, error: 'Status_4 is required' });
//     }

//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId,
//       range: 'Contractor_Selection_FMS!A7:B',
//     });

//     const data = response.data.values || [];
//     let targetRowIndex = -1;

//     for (let i = 1; i < data.length; i++) {
//       const rowUid = (data[i][1] || '').toString().trim();
//       if (rowUid === uid.toString().trim()) {
//         targetRowIndex = i + 7; // header row 7
//         break;
//       }
//     }

//     if (targetRowIndex === -1) {
//       return res.status(404).json({ success: false, error: 'UID not found' });
//     }

//     // PDF → Drive
//     let pdfUrl = '';
//     if (pdfBase64) {
//       const ext = (pdfFileName || '').toLowerCase().endsWith('.pdf') ? 'pdf' : 'jpg';
//       const name = `work_order_${uid}_${Date.now()}.${ext}`;
//       pdfUrl = await uploadToGoogleDrive(pdfBase64, name);
//     }

//     // AI=34 ... AP=41
//     // AO (Time Delay 5) = blank always
//     const updateRange = `Contractor_Selection_FMS!AI${targetRowIndex}:AP${targetRowIndex}`;
//     const updateValues = [[
//       status4 || '',                    // AI Status_4
//       location4 || '',                  // AJ Location_4
//       unitNo4 || '',                    // AK Unit_No._4
//       workOrderNo4 || '',               // AL Work_Order_No._4
//       pdfUrl || '',                     // AM Pdf_Url_4
//       workOrderBasicValue4 || '',       // AN Work_Order_Basic_Value_4
//       '',                               // AO Time Delay 5 — skip
//       remark4 || '',                    // AP Remark_4
//     ]];

//     await sheets.spreadsheets.values.update({
//       spreadsheetId,
//       range: updateRange,
//       valueInputOption: 'USER_ENTERED',
//       resource: { values: updateValues },
//     });

//     res.json({
//       success: true,
//       message: '1st Meeting Attend saved',
//       data: {
//         uid,
//         status4,
//         location4,
//         unitNo4,
//         workOrderNo4,
//         pdfUrl,
//         workOrderBasicValue4,
//         remark4: remark4 || '',
//         savedAt: getISTTimestamp(),
//       },
//     });
//   } catch (error) {
//     console.error('POST /Post_1st_Meeting_Attend:', error.message);
//     res.status(500).json({ success: false, error: 'Failed to update data' });
//   }
// });

// module.exports = router;





const express = require('express');
const { sheets, drive, workSpredSheetIdContractorSelection } = require('../../config/googleSheet');
const { Readable } = require('stream');
const router = express.Router();

const spreadsheetId = workSpredSheetIdContractorSelection;
const SHEET_NAME = 'Contractor_Selection_FMS';
const HEADER_ROW = 7; // Row 7 header, data row 8 se

// =====================================================
// Column index map (Contractor_Selection_FMS)
// =====================================================
const COL = {
  TIMESTAMP: 0,               // A
  UID: 1,                     // B
  PROJECT_NAME: 2,            // C  Project_Name_1
  PROJECT_LOCATION: 3,        // D  Project_Location_1
  PROJECT_TYPE: 4,            // E  Project_Type_1
  WORK_RATE_TYPE: 5,          // F  Work_Rate_Type_1
  // G, H, I -> Blank
  CONTRACTOR_NAME: 9,         // J
  CONTRACTOR_FIRM: 10,        // K
  CONTRACTOR_CONTACT: 11,     // L
  CONTRACTOR_TYPE: 12,        // M
  GST_CERTIFICATE: 13,        // N
  TURNOVER: 14,               // O
  NO_OF_PROJECT: 15,          // P
  NO_OF_CURRENT_PROJECT: 16,  // Q
  WORK_CATEGORY: 17,          // R  Work Category_3
  WORK_DESCRIPTION: 18,       // S  Work_Description_3
  EST_AREA_QTY: 19,           // T
  UNIT: 20,                   // U
  RATE: 21,                   // V  Quoted Rate_3
  TOTAL_VALUE: 22,            // W  Quoted Total_Value_3
  QUOTATION_NO: 23,           // X
  QUOTATION_PDF_URL: 24,      // Y
  ACTUAL_3: 25,               // Z  Actual_3
  STATUS_3: 26,               // AA Status_3
  APPROVAL_RATE_3: 27,        // AB Rate_3 (approved)
  APPROVAL_TOTAL_3: 28,       // AC Total_Value_3 (approved)
  REMARK_3: 29,               // AD Remark_3
  PLANNED_4: 30,              // AE Planned_4
  ACTUAL_4: 31,               // AF Actual_4
  // AG Status_4 | AH Location_4 | AI Unit_No._4 | AJ Work_Order_No._4 |
  // AK Pdf_Url_4 | AL Work_Order_Basic_Value_4 | AM Time Delay 5 | AN Remark_4
};

function getISTTimestamp() {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const dd = String(ist.getDate()).padStart(2, '0');
  const mm = String(ist.getMonth() + 1).padStart(2, '0');
  const yyyy = ist.getFullYear();
  const hh = String(ist.getHours()).padStart(2, '0');
  const min = String(ist.getMinutes()).padStart(2, '0');
  const ss = String(ist.getSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

const str = (v) => (v ?? '').toString();

async function uploadToGoogleDrive(base64Data, fileName) {
  if (!base64Data || typeof base64Data !== 'string') return '';
  const match = base64Data.match(/^data:([a-zA-Z0-9\/\-\+\.]+);base64,(.+)$/);
  if (!match) return '';

  try {
    const buffer = Buffer.from(match[2], 'base64');
    const fileStream = new Readable();
    fileStream.push(buffer);
    fileStream.push(null);

    const res = await drive.files.create({
      resource: {
        name: fileName,
        parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
      },
      media: { mimeType: match[1], body: fileStream },
      fields: 'id',
      supportsAllDrives: true,
    });

    const fileId = res.data.id;
    await drive.permissions.create({
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
      supportsAllDrives: true,
    });

    return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
  } catch (err) {
    console.error('[DRIVE ERROR]', err.message);
    return '';
  }
}

// =====================================================
// GET: AA = Approved + AE (Planned_4) filled + AF (Actual_4) empty
// =====================================================
router.get('/Get_1st_Meeting_Attend', async (req, res) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${SHEET_NAME}!A${HEADER_ROW}:AN`,
    });

    let rows = response.data.values || [];
    const headerRow = rows[0] || [];
    if (rows.length > 0) rows = rows.slice(1); // header skip

    // Debug: har row kis wajah se skip hui — /api/Get_1st_Meeting_Attend?debug=1
    const skipped = { noUid: 0, notApproved: 0, plannedEmpty: 0, actualFilled: 0 };

    const filteredData = rows
      .filter((row) => {
        const uid = str(row[COL.UID]).trim();
        const status3 = str(row[COL.STATUS_3]).trim().toLowerCase();
        const planned4 = str(row[COL.PLANNED_4]).trim();
        const actual4 = str(row[COL.ACTUAL_4]).trim();

        if (!uid) { skipped.noUid++; return false; }
        if (status3 !== 'approved') { skipped.notApproved++; return false; } // Reject / pending → nahi
        if (!planned4) { skipped.plannedEmpty++; return false; }             // Planned_4 empty → nahi
        if (actual4 !== '') { skipped.actualFilled++; return false; }        // already done → nahi
        return true;
      })
      .map((row) => ({
        timestamp: str(row[COL.TIMESTAMP]),
        uid: str(row[COL.UID]),

        projectName: str(row[COL.PROJECT_NAME]),
        projectLocation: str(row[COL.PROJECT_LOCATION]),
        projectType: str(row[COL.PROJECT_TYPE]),
        workRateType: str(row[COL.WORK_RATE_TYPE]),

        contractorName: str(row[COL.CONTRACTOR_NAME]),
        firmName: str(row[COL.CONTRACTOR_FIRM]),
        contractorContact: str(row[COL.CONTRACTOR_CONTACT]),
        contractorType: str(row[COL.CONTRACTOR_TYPE]),
        gstCertificate: str(row[COL.GST_CERTIFICATE]),
        basicTurnOver: str(row[COL.TURNOVER]),
        noOfProject: str(row[COL.NO_OF_PROJECT]),
        noOfCurrentProject: str(row[COL.NO_OF_CURRENT_PROJECT]),

        workCategory: str(row[COL.WORK_CATEGORY]),
        workDescription: str(row[COL.WORK_DESCRIPTION]),
        estimatedQty: str(row[COL.EST_AREA_QTY]),
        unit: str(row[COL.UNIT]),
        rate: str(row[COL.RATE]),
        totalValue: str(row[COL.TOTAL_VALUE]),
        quotationNo: str(row[COL.QUOTATION_NO]),
        quotationPdfUrl: str(row[COL.QUOTATION_PDF_URL]),

        actual3: str(row[COL.ACTUAL_3]),
        status3: str(row[COL.STATUS_3]),
        approvedRate3: str(row[COL.APPROVAL_RATE_3]),
        approvedTotal3: str(row[COL.APPROVAL_TOTAL_3]),
        remark3: str(row[COL.REMARK_3]),

        planned4: str(row[COL.PLANNED_4]),
      }));

    const result = { success: true, data: filteredData, total: filteredData.length };

    if (req.query.debug) {
      // Code kis column ko kya samajh raha hai vs sheet ka asli header
      const colCheck = {};
      for (const [key, idx] of Object.entries(COL)) colCheck[key] = str(headerRow[idx]);
      result.debug = {
        totalRows: rows.length,
        skipped,
        colCheck,
        sample: rows.slice(-3).map((row) => ({
          uid: str(row[COL.UID]),
          status3_AA: str(row[COL.STATUS_3]),
          planned4_AE: str(row[COL.PLANNED_4]),
          actual4_AF: str(row[COL.ACTUAL_4]),
        })),
      };
    }

    res.json(result);
  } catch (error) {
    console.error('GET /Get_1st_Meeting_Attend:', error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch data' });
  }
});

// =====================================================
// POST:
// AF = Actual_4 (auto datetime)
// AG Status_4 | AH Location_4 | AI Unit_No._4 | AJ Work_Order_No._4 |
// AK Pdf_Url_4 | AL Work_Order_Basic_Value_4 | AN Remark_4
// AM (Time Delay 5) ko chhua nahi jaata — formula safe rahega
// =====================================================
router.post('/Post_1st_Meeting_Attend', async (req, res) => {
  try {
    const {
      uid,
      status4,
      location4,
      unitNo4,
      workOrderNo4,
      workOrderBasicValue4,
      remark4,
      pdfBase64,
      pdfFileName,
    } = req.body;

    if (!uid) {
      return res.status(400).json({ success: false, error: 'UID is required' });
    }
    if (!status4) {
      return res.status(400).json({ success: false, error: 'Status_4 is required' });
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${SHEET_NAME}!A${HEADER_ROW}:B`,
    });

    const data = response.data.values || [];
    let targetRowIndex = -1;

    for (let i = 1; i < data.length; i++) {
      if (str(data[i][1]).trim() === str(uid).trim()) {
        targetRowIndex = i + HEADER_ROW;
        break;
      }
    }

    if (targetRowIndex === -1) {
      return res.status(404).json({ success: false, error: 'UID not found' });
    }

    // PDF → Drive
    let pdfUrl = '';
    if (pdfBase64) {
      const ext = (pdfFileName || '').toLowerCase().endsWith('.pdf') ? 'pdf' : 'jpg';
      const name = `work_order_${uid}_${Date.now()}.${ext}`;
      pdfUrl = await uploadToGoogleDrive(pdfBase64, name);
    }

    const actual4 = getISTTimestamp();
    const r = targetRowIndex;

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      resource: {
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `${SHEET_NAME}!AF${r}:AL${r}`,
            values: [[
              actual4,                    // AF Actual_4
              status4 || '',              // AG Status_4
              location4 || '',            // AH Location_4
              unitNo4 || '',              // AI Unit_No._4
              workOrderNo4 || '',         // AJ Work_Order_No._4
              pdfUrl || '',               // AK Pdf_Url_4
              workOrderBasicValue4 || '', // AL Work_Order_Basic_Value_4
            ]],
          },
          {
            range: `${SHEET_NAME}!AN${r}`,
            values: [[remark4 || '']],    // AN Remark_4
          },
        ],
      },
    });

    res.json({
      success: true,
      message: '1st Meeting Attend saved',
      data: {
        uid,
        actual4,
        status4,
        location4,
        unitNo4,
        workOrderNo4,
        pdfUrl,
        workOrderBasicValue4,
        remark4: remark4 || '',
      },
    });
  } catch (error) {
    console.error('POST /Post_1st_Meeting_Attend:', error.message);
    res.status(500).json({ success: false, error: 'Failed to update data' });
  }
});

module.exports = router;
