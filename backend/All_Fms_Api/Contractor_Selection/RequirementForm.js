


// const express = require('express');
// const { sheets, drive, workSpredSheetIdContractorSelection } = require('../../config/googleSheet');
// const { Readable } = require('stream');

// const router = express.Router();

// // =====================================================
// // Sheet column layout: Contractor_Selection_FMS  (A → Y)
// // =====================================================
// const SHEET_NAME = 'Contractor_Selection_FMS';
// const DATA_START_ROW = 7;
// const TOTAL_COLS = 25; // A..Y

// const COL = {
//   TIMESTAMP: 0,               // A
//   UID: 1,                     // B
//   PROJECT_NAME: 2,            // C  Project_Name_1
//   PROJECT_LOCATION: 3,        // D  Project_Location_1
//   PROJECT_TYPE: 4,            // E  Project_Type_1
//   WORK_RATE_TYPE: 5,          // F  Work_Rate_Type_1 (LABOUR RATE / WITH MATERIAL RATE)
//   // G, H, I  -> Blank_1 (6, 7, 8)
//   CONTRACTOR_NAME: 9,         // J  Contractor_Name_2
//   CONTRACTOR_FIRM: 10,        // K  Contractor_Firm_Name_2
//   CONTRACTOR_CONTACT: 11,     // L  Contractor_Contact_No_2
//   CONTRACTOR_TYPE: 12,        // M  Contractor_Type_2
//   GST_CERTIFICATE: 13,        // N  GST_Certificate_2
//   TURNOVER: 14,               // O  Basic_Turn_Over_2
//   NO_OF_PROJECT: 15,          // P  No._Of_Project_2
//   NO_OF_CURRENT_PROJECT: 16,  // Q  No._Of_Current_Project_2
//   WORK_CATEGORY: 17,          // R  Work Category_3
//   WORK_DESCRIPTION: 18,       // S  Work_Description_3
//   EST_AREA_QTY: 19,           // T  Estimated_Area/Qty_3
//   UNIT: 20,                   // U  Unit_3
//   RATE: 21,                   // V  Rate_3
//   TOTAL_VALUE: 22,            // W  Total_Value_3
//   QUOTATION_NO: 23,           // X  Quotation_No._3
//   QUOTATION_PDF_URL: 24,      // Y  Quotation_Pdf_Url_3
// };

// // Helper: Get IST Timestamp in DD/MM/YYYY HH:mm:ss format
// function getISTTimestamp() {
//   const now = new Date();
//   const istDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

//   const day = String(istDate.getDate()).padStart(2, '0');
//   const month = String(istDate.getMonth() + 1).padStart(2, '0');
//   const year = istDate.getFullYear();

//   const hours = String(istDate.getHours()).padStart(2, '0');
//   const minutes = String(istDate.getMinutes()).padStart(2, '0');
//   const seconds = String(istDate.getSeconds()).padStart(2, '0');

//   return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
// }

// // Helper: Upload file to Google Drive
// async function uploadToGoogleDrive(base64Data, fileName) {
//   if (!base64Data || typeof base64Data !== 'string') return '';

//   const match = base64Data.match(/^data:([a-zA-Z0-9\/\-\+\.]+);base64,(.+)$/);
//   if (!match) return '';

//   const mimeType = match[1];
//   const base64Content = match[2];

//   try {
//     const buffer = Buffer.from(base64Content, 'base64');
//     const fileStream = new Readable();
//     fileStream.push(buffer);
//     fileStream.push(null);

//     const fileMetadata = {
//       name: fileName,
//       parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
//     };

//     const media = { mimeType, body: fileStream };

//     const res = await drive.files.create({
//       resource: fileMetadata,
//       media: media,
//       fields: 'id, webViewLink',
//       supportsAllDrives: true,
//     });

//     const fileId = res.data.id;
//     await drive.permissions.create({
//       fileId,
//       requestBody: { role: 'reader', type: 'anyone' },
//       supportsAllDrives: true,
//     });

//     return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
//   } catch (error) {
//     console.error(`[DRIVE ERROR] ${fileName}:`, error.message);
//     return '';
//   }
// }

// // Helper: text normalize (space/case ka farak ignore) — matching ke liye
// const norm = (v) => (v ?? '').toString().trim().toLowerCase().replace(/\s+/g, ' ');

// // Quotation group key = Project_Name + Project_Location + Work Category + Work Description
// const quoteGroupKey = (name, location, category, description) =>
//   [name, location, category, description].map(norm).join('||');

// const extractNum = (val) => {
//   const m = (val ?? '').toString().match(/\d+/);
//   return m ? parseInt(m[0], 10) : 0;
// };

// // =====================================================
// // GET: Dropdowns from Project_Data sheet (Including UNITS)
// // =====================================================
// router.get('/project-dropdowns', async (req, res) => {
//   try {
//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId: workSpredSheetIdContractorSelection,
//       range: 'Project_Data!A1:Z',
//     });

//     const rows = response.data.values || [];
//     if (rows.length < 2) {
//       return res.json({
//         success: true,
//         projectNames: [],
//         projectTypes: [],
//         workCategories: [],
//         contractorTypes: [],
//         units: [],
//       });
//     }

//     const headers = rows[0].map((h) => (h || '').toString().trim().toLowerCase());
//     const dataRows = rows.slice(1);

//     const findCol = (...possibleNames) => {
//       for (const name of possibleNames) {
//         const idx = headers.findIndex(
//           (h) => h === name.toLowerCase() || h.includes(name.toLowerCase())
//         );
//         if (idx !== -1) return idx;
//       }
//       return -1;
//     };

//     const colProjectName = findCol('project_name', 'project name');
//     const colProjectType = findCol('project_type', 'project type');
//     const colWorkCategory = findCol('work_category', 'work category');
//     const colContractorType = findCol('contractor_type', 'contractor type');

//     // Column J (Index 9) se Unit ayega
//     let colUnit = findCol('unit', 'units', 'uom');
//     if (colUnit < 0) colUnit = 9;

//     const extractUnique = (colIndex) => {
//       if (colIndex < 0) return [];
//       return [
//         ...new Set(
//           dataRows
//             .map((row) => (row[colIndex] || '').toString().trim())
//             .filter((v) => v !== '')
//         ),
//       ].sort();
//     };

//     res.json({
//       success: true,
//       projectNames: extractUnique(colProjectName),
//       projectTypes: extractUnique(colProjectType),
//       workCategories: extractUnique(colWorkCategory),
//       contractorTypes: extractUnique(colContractorType),
//       units: extractUnique(colUnit),
//     });
//   } catch (error) {
//     console.error('GET /project-dropdowns Error:', error.message);
//     res.status(500).json({ success: false, error: 'Failed to fetch dropdowns' });
//   }
// });

// // =====================================================
// // POST: Submit Contractor Form
// // Body: array of rows — har (contractor × quotation item) ki ek row
// // =====================================================
// router.post('/submit-contractor', async (req, res) => {
//   try {
//     const payload = Array.isArray(req.body) ? req.body : [req.body];

//     if (!payload.length) {
//       return res.status(400).json({ success: false, message: 'No data provided' });
//     }

//     // Basic server-side check — quotation no. inhi 4 fields pe depend karta hai
//     for (let i = 0; i < payload.length; i++) {
//       const c = payload[i] || {};
//       if (!norm(c.Project_Name_1) || !norm(c.Project_Location_1) ||
//           !norm(c.Work_Category_3) || !norm(c.Work_Description_3)) {
//         return res.status(400).json({
//           success: false,
//           message: `Row ${i + 1}: Project Name, Location, Work Category aur Work Description required hai`,
//         });
//       }
//     }

//     const sheetRes = await sheets.spreadsheets.values.get({
//       spreadsheetId: workSpredSheetIdContractorSelection,
//       range: `${SHEET_NAME}!A${DATA_START_ROW}:Y`,
//     });

//     const existingRows = sheetRes.data.values || [];

//     // ---------- Auto UID (poori sheet me max + 1) ----------
//     const existingUIDNums = existingRows
//       .map((row) => row[COL.UID])
//       .filter(Boolean)
//       .map(extractNum);
//     let nextUID = (existingUIDNums.length ? Math.max(...existingUIDNums) : 0) + 1;

//     // ---------- Quotation No. per group ----------
//     // Same Project_Name + Project_Location + Work Category + Work Description
//     // => 1, 2, 3 ... ; naya combination => 1 se shuru
//     const lastQuoteByGroup = new Map();
//     for (const row of existingRows) {
//       if (!row[COL.UID] && !row[COL.PROJECT_NAME]) continue; // khali row skip
//       const key = quoteGroupKey(
//         row[COL.PROJECT_NAME],
//         row[COL.PROJECT_LOCATION],
//         row[COL.WORK_CATEGORY],
//         row[COL.WORK_DESCRIPTION]
//       );
//       const g = lastQuoteByGroup.get(key) || { count: 0, max: 0 };
//       g.count += 1;
//       g.max = Math.max(g.max, extractNum(row[COL.QUOTATION_NO]));
//       lastQuoteByGroup.set(key, g);
//     }
//     // Last number = max(rows ki ginti, sabse bada quote no.) — blank quote no. wali row bhi count hogi
//     for (const [key, g] of lastQuoteByGroup) {
//       lastQuoteByGroup.set(key, Math.max(g.count, g.max));
//     }

//     const getNextQuoteNo = (c) => {
//       const key = quoteGroupKey(
//         c.Project_Name_1,
//         c.Project_Location_1,
//         c.Work_Category_3,
//         c.Work_Description_3
//       );
//       const next = (lastQuoteByGroup.get(key) || 0) + 1;
//       lastQuoteByGroup.set(key, next); // same submit me dobara aaye to aage badhe
//       return next;
//     };

//     const timestamp = getISTTimestamp();

//     // Quotation File: ek hi baar upload — wahi link sabhi rows me jayega
//     const fileRow = payload.find((c) => c.Quotation_Pdf_Base64);
//     let sharedQuotationUrl = '';
//     if (fileRow) {
//       const ext = (fileRow.Quotation_File_Name || '').toLowerCase().endsWith('.pdf') ? 'pdf' : 'jpg';
//       const firstUID = `UID-${String(nextUID).padStart(3, '0')}`;
//       const fileName = `quotation_${firstUID}_${Date.now()}.${ext}`;
//       sharedQuotationUrl = await uploadToGoogleDrive(fileRow.Quotation_Pdf_Base64, fileName);
//     }

//     const values = await Promise.all(
//       payload.map(async (c) => {
//         const currentUID = `UID-${String(nextUID++).padStart(3, '0')}`;
//         const quoteNo = getNextQuoteNo(c);
//         const quotationUrl = c.Quotation_Pdf_Url_3 || sharedQuotationUrl;

//         const row = new Array(TOTAL_COLS).fill('');
//         row[COL.TIMESTAMP] = timestamp;
//         row[COL.UID] = currentUID;
//         row[COL.PROJECT_NAME] = c.Project_Name_1 || '';
//         row[COL.PROJECT_LOCATION] = c.Project_Location_1 || '';
//         row[COL.PROJECT_TYPE] = c.Project_Type_1 || '';
//         row[COL.WORK_RATE_TYPE] = c.Work_Rate_Type_1 || '';
//         row[COL.CONTRACTOR_NAME] = c.Contractor_Name_2 || '';
//         row[COL.CONTRACTOR_FIRM] = c.Contractor_Firm_Name_2 || '';
//         row[COL.CONTRACTOR_CONTACT] = c.Contractor_Contact_No_2 || '';
//         row[COL.CONTRACTOR_TYPE] = c.Contractor_Type_2 || '';
//         row[COL.GST_CERTIFICATE] = c.GST_Certificate_2 || '';
//         row[COL.TURNOVER] = c.Basic_Turn_Over_2 || '';
//         row[COL.NO_OF_PROJECT] = c.No_Of_Project_2 || '';
//         row[COL.NO_OF_CURRENT_PROJECT] = c.No_Of_Current_Project_2 || '';
//         row[COL.WORK_CATEGORY] = (c.Work_Category_3 || '').trim();
//         row[COL.WORK_DESCRIPTION] = (c.Work_Description_3 || '').trim();
//         row[COL.EST_AREA_QTY] = c.Estimated_Area_Qty_3 || '';
//         row[COL.UNIT] = c.Unit_3 || '';
//         row[COL.RATE] = c.Rate_3 || '';
//         row[COL.TOTAL_VALUE] = c.Total_Value_3 || '';
//         row[COL.QUOTATION_NO] = quoteNo;
//         row[COL.QUOTATION_PDF_URL] = quotationUrl;
//         return row;
//       })
//     );

//     await sheets.spreadsheets.values.append({
//       spreadsheetId: workSpredSheetIdContractorSelection,
//       range: `${SHEET_NAME}!A:Y`,
//       valueInputOption: 'USER_ENTERED',
//       insertDataOption: 'INSERT_ROWS',
//       resource: { values },
//     });

//     res.json({
//       success: true,
//       message: 'Contractor data saved successfully',
//       rowsAdded: values.length,
//       rows: values.map((r) => ({
//         uid: r[COL.UID],
//         workCategory: r[COL.WORK_CATEGORY],
//         workDescription: r[COL.WORK_DESCRIPTION],
//         quotationNo: r[COL.QUOTATION_NO],
//       })),
//     });
//   } catch (error) {
//     console.error('[FATAL] /submit-contractor:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Failed to save data',
//       error: error.message,
//     });
//   }
// });

// module.exports = router;





const express = require('express');
const { sheets, drive, workSpredSheetIdContractorSelection } = require('../../config/googleSheet');
const { Readable } = require('stream');

const router = express.Router();

// =====================================================
// Sheet column layout: Contractor_Selection_FMS  (A → Y)
// =====================================================
const SHEET_NAME = 'Contractor_Selection_FMS';
const DATA_START_ROW = 7;
const TOTAL_COLS = 25; // A..Y

const COL = {
  TIMESTAMP: 0,               // A
  UID: 1,                     // B
  PROJECT_NAME: 2,            // C  Project_Name_1
  PROJECT_LOCATION: 3,        // D  Project_Location_1
  PROJECT_TYPE: 4,            // E  Project_Type_1
  WORK_RATE_TYPE: 5,          // F  Work_Rate_Type_1 (LABOUR RATE / WITH MATERIAL RATE)
  QUOTATION_REMARK: 6,        // G  Quotation_Remark_3 (har quotation ka remark)
  // H, I  -> Blank_1 (7, 8)
  CONTRACTOR_NAME: 9,         // J  Contractor_Name_2
  CONTRACTOR_FIRM: 10,        // K  Contractor_Firm_Name_2
  CONTRACTOR_CONTACT: 11,     // L  Contractor_Contact_No_2
  CONTRACTOR_TYPE: 12,        // M  Contractor_Type_2
  GST_CERTIFICATE: 13,        // N  GST_Certificate_2
  TURNOVER: 14,               // O  Basic_Turn_Over_2
  NO_OF_PROJECT: 15,          // P  No._Of_Project_2
  NO_OF_CURRENT_PROJECT: 16,  // Q  No._Of_Current_Project_2
  WORK_CATEGORY: 17,          // R  Work Category_3
  WORK_DESCRIPTION: 18,       // S  Work_Description_3
  EST_AREA_QTY: 19,           // T  Estimated_Area/Qty_3
  UNIT: 20,                   // U  Unit_3
  RATE: 21,                   // V  Rate_3
  TOTAL_VALUE: 22,            // W  Total_Value_3
  QUOTATION_NO: 23,           // X  Quotation_No._3
  QUOTATION_PDF_URL: 24,      // Y  Quotation_Pdf_Url_3
};

// Helper: Get IST Timestamp in DD/MM/YYYY HH:mm:ss format
function getISTTimestamp() {
  const now = new Date();
  const istDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

  const day = String(istDate.getDate()).padStart(2, '0');
  const month = String(istDate.getMonth() + 1).padStart(2, '0');
  const year = istDate.getFullYear();

  const hours = String(istDate.getHours()).padStart(2, '0');
  const minutes = String(istDate.getMinutes()).padStart(2, '0');
  const seconds = String(istDate.getSeconds()).padStart(2, '0');

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

// Helper: Upload file to Google Drive
async function uploadToGoogleDrive(base64Data, fileName) {
  if (!base64Data || typeof base64Data !== 'string') return '';

  const match = base64Data.match(/^data:([a-zA-Z0-9\/\-\+\.]+);base64,(.+)$/);
  if (!match) return '';

  const mimeType = match[1];
  const base64Content = match[2];

  try {
    const buffer = Buffer.from(base64Content, 'base64');
    const fileStream = new Readable();
    fileStream.push(buffer);
    fileStream.push(null);

    const fileMetadata = {
      name: fileName,
      parents: [process.env.GOOGLE_DRIVE_FOLDER_ID],
    };

    const media = { mimeType, body: fileStream };

    const res = await drive.files.create({
      resource: fileMetadata,
      media: media,
      fields: 'id, webViewLink',
      supportsAllDrives: true,
    });

    const fileId = res.data.id;
    await drive.permissions.create({
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
      supportsAllDrives: true,
    });

    return `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;
  } catch (error) {
    console.error(`[DRIVE ERROR] ${fileName}:`, error.message);
    return '';
  }
}

// Helper: text normalize (space/case ka farak ignore) — matching ke liye
const norm = (v) => (v ?? '').toString().trim().toLowerCase().replace(/\s+/g, ' ');

// Quotation group key = Project_Name + Project_Location + Work Category + Work Description
const quoteGroupKey = (name, location, category, description) =>
  [name, location, category, description].map(norm).join('||');

const extractNum = (val) => {
  const m = (val ?? '').toString().match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
};

// =====================================================
// GET: Dropdowns from Project_Data sheet (Including UNITS)
// =====================================================
router.get('/project-dropdowns', async (req, res) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: workSpredSheetIdContractorSelection,
      range: 'Project_Data!A1:Z',
    });

    const rows = response.data.values || [];
    if (rows.length < 2) {
      return res.json({
        success: true,
        projectNames: [],
        projectTypes: [],
        workCategories: [],
        contractorTypes: [],
        units: [],
      });
    }

    const headers = rows[0].map((h) => (h || '').toString().trim().toLowerCase());
    const dataRows = rows.slice(1);

    const findCol = (...possibleNames) => {
      for (const name of possibleNames) {
        const idx = headers.findIndex(
          (h) => h === name.toLowerCase() || h.includes(name.toLowerCase())
        );
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const colProjectName = findCol('project_name', 'project name');
    const colProjectType = findCol('project_type', 'project type');
    const colWorkCategory = findCol('work_category', 'work category');
    const colContractorType = findCol('contractor_type', 'contractor type');

    // Column J (Index 9) se Unit ayega
    let colUnit = findCol('unit', 'units', 'uom');
    if (colUnit < 0) colUnit = 9;

    const extractUnique = (colIndex) => {
      if (colIndex < 0) return [];
      return [
        ...new Set(
          dataRows
            .map((row) => (row[colIndex] || '').toString().trim())
            .filter((v) => v !== '')
        ),
      ].sort();
    };

    res.json({
      success: true,
      projectNames: extractUnique(colProjectName),
      projectTypes: extractUnique(colProjectType),
      workCategories: extractUnique(colWorkCategory),
      contractorTypes: extractUnique(colContractorType),
      units: extractUnique(colUnit),
    });
  } catch (error) {
    console.error('GET /project-dropdowns Error:', error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch dropdowns' });
  }
});

// =====================================================
// POST: Submit Contractor Form
// Body: array of rows — har (contractor × quotation item) ki ek row
// =====================================================
router.post('/submit-contractor', async (req, res) => {
  try {
    const payload = Array.isArray(req.body) ? req.body : [req.body];

    if (!payload.length) {
      return res.status(400).json({ success: false, message: 'No data provided' });
    }

    // Basic server-side check — quotation no. inhi 4 fields pe depend karta hai
    for (let i = 0; i < payload.length; i++) {
      const c = payload[i] || {};
      if (!norm(c.Project_Name_1) || !norm(c.Project_Location_1) ||
          !norm(c.Work_Category_3) || !norm(c.Work_Description_3)) {
        return res.status(400).json({
          success: false,
          message: `Row ${i + 1}: Project Name, Location, Work Category aur Work Description required hai`,
        });
      }
    }

    const sheetRes = await sheets.spreadsheets.values.get({
      spreadsheetId: workSpredSheetIdContractorSelection,
      range: `${SHEET_NAME}!A${DATA_START_ROW}:Y`,
    });

    const existingRows = sheetRes.data.values || [];

    // ---------- Auto UID (poori sheet me max + 1) ----------
    const existingUIDNums = existingRows
      .map((row) => row[COL.UID])
      .filter(Boolean)
      .map(extractNum);
    let nextUID = (existingUIDNums.length ? Math.max(...existingUIDNums) : 0) + 1;

    // ---------- Quotation No. per group ----------
    // Same Project_Name + Project_Location + Work Category + Work Description
    // => 1, 2, 3 ... ; naya combination => 1 se shuru
    const lastQuoteByGroup = new Map();
    for (const row of existingRows) {
      if (!row[COL.UID] && !row[COL.PROJECT_NAME]) continue; // khali row skip
      const key = quoteGroupKey(
        row[COL.PROJECT_NAME],
        row[COL.PROJECT_LOCATION],
        row[COL.WORK_CATEGORY],
        row[COL.WORK_DESCRIPTION]
      );
      const g = lastQuoteByGroup.get(key) || { count: 0, max: 0 };
      g.count += 1;
      g.max = Math.max(g.max, extractNum(row[COL.QUOTATION_NO]));
      lastQuoteByGroup.set(key, g);
    }
    // Last number = max(rows ki ginti, sabse bada quote no.) — blank quote no. wali row bhi count hogi
    for (const [key, g] of lastQuoteByGroup) {
      lastQuoteByGroup.set(key, Math.max(g.count, g.max));
    }

    const getNextQuoteNo = (c) => {
      const key = quoteGroupKey(
        c.Project_Name_1,
        c.Project_Location_1,
        c.Work_Category_3,
        c.Work_Description_3
      );
      const next = (lastQuoteByGroup.get(key) || 0) + 1;
      lastQuoteByGroup.set(key, next); // same submit me dobara aaye to aage badhe
      return next;
    };

    const timestamp = getISTTimestamp();

    // Quotation File: ek hi baar upload — wahi link sabhi rows me jayega
    const fileRow = payload.find((c) => c.Quotation_Pdf_Base64);
    let sharedQuotationUrl = '';
    if (fileRow) {
      const ext = (fileRow.Quotation_File_Name || '').toLowerCase().endsWith('.pdf') ? 'pdf' : 'jpg';
      const firstUID = `UID-${String(nextUID).padStart(3, '0')}`;
      const fileName = `quotation_${firstUID}_${Date.now()}.${ext}`;
      sharedQuotationUrl = await uploadToGoogleDrive(fileRow.Quotation_Pdf_Base64, fileName);
    }

    const values = await Promise.all(
      payload.map(async (c) => {
        const currentUID = `UID-${String(nextUID++).padStart(3, '0')}`;
        const quoteNo = getNextQuoteNo(c);
        const quotationUrl = c.Quotation_Pdf_Url_3 || sharedQuotationUrl;

        const row = new Array(TOTAL_COLS).fill('');
        row[COL.TIMESTAMP] = timestamp;
        row[COL.UID] = currentUID;
        row[COL.PROJECT_NAME] = c.Project_Name_1 || '';
        row[COL.PROJECT_LOCATION] = c.Project_Location_1 || '';
        row[COL.PROJECT_TYPE] = c.Project_Type_1 || '';
        row[COL.WORK_RATE_TYPE] = c.Work_Rate_Type_1 || '';
        row[COL.QUOTATION_REMARK] = (c.Quotation_Remark_3 || '').trim();
        row[COL.CONTRACTOR_NAME] = c.Contractor_Name_2 || '';
        row[COL.CONTRACTOR_FIRM] = c.Contractor_Firm_Name_2 || '';
        row[COL.CONTRACTOR_CONTACT] = c.Contractor_Contact_No_2 || '';
        row[COL.CONTRACTOR_TYPE] = c.Contractor_Type_2 || '';
        row[COL.GST_CERTIFICATE] = c.GST_Certificate_2 || '';
        row[COL.TURNOVER] = c.Basic_Turn_Over_2 || '';
        row[COL.NO_OF_PROJECT] = c.No_Of_Project_2 || '';
        row[COL.NO_OF_CURRENT_PROJECT] = c.No_Of_Current_Project_2 || '';
        row[COL.WORK_CATEGORY] = (c.Work_Category_3 || '').trim();
        row[COL.WORK_DESCRIPTION] = (c.Work_Description_3 || '').trim();
        row[COL.EST_AREA_QTY] = c.Estimated_Area_Qty_3 || '';
        row[COL.UNIT] = c.Unit_3 || '';
        row[COL.RATE] = c.Rate_3 || '';
        row[COL.TOTAL_VALUE] = c.Total_Value_3 || '';
        row[COL.QUOTATION_NO] = quoteNo;
        row[COL.QUOTATION_PDF_URL] = quotationUrl;
        return row;
      })
    );

    await sheets.spreadsheets.values.append({
      spreadsheetId: workSpredSheetIdContractorSelection,
      range: `${SHEET_NAME}!A:Y`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      resource: { values },
    });

    res.json({
      success: true,
      message: 'Contractor data saved successfully',
      rowsAdded: values.length,
      rows: values.map((r) => ({
        uid: r[COL.UID],
        workCategory: r[COL.WORK_CATEGORY],
        workDescription: r[COL.WORK_DESCRIPTION],
        quotationNo: r[COL.QUOTATION_NO],
      })),
    });
  } catch (error) {
    console.error('[FATAL] /submit-contractor:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save data',
      error: error.message,
    });
  }
});

module.exports = router;
