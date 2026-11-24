// const express = require('express');
// const { sheets, workSpredSheetIdContractorSelection } = require('../../config/googleSheet');

// const router = express.Router();

// // IST Timestamp → DD/MM/YYYY HH:mm:ss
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

// // =====================================================
// // GET: Contractor Selection data
// // Rule:
// // AC Status_3 empty      → fetch hoga
// // AC Status_3 Approved   → fetch hoga
// // AC Status_3 Reject     → fetch nahi hoga
// // AC Status_3 Rejected   → fetch nahi hoga
// // =====================================================
// router.get('/Approval_For_Meeting', async (req, res) => {
//   try {
//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId: workSpredSheetIdContractorSelection,
//       range: 'Contractor_Selection_FMS!A7:AD',
//     });

//     let rows = response.data.values || [];

//     // Row 7 header hai, isliye skip
//     if (rows.length > 0) rows = rows.slice(1);

//     // Column index map:
//     // A=0 Timestamp
//     // B=1 UID
//     // C=2 Project_Name_1
//     // D=3 Project_Location_1
//     // E=4 Project_Type_1
//     // F=5 Work_Category_1
//     // G=6 Work_Description_1
//     // H=7 Remark_1
//     // I=8 Blank
//     // J=9 Blank
//     // K=10 Blank
//     // L=11 Contractor_Name_2
//     // M=12 Contractor_Firm_Name_2
//     // N=13 Contractor_Contact_No_2
//     // O=14 Contractor_Type_2
//     // P=15 GST_Certificate_2
//     // Q=16 Basic_Turn_Over_2
//     // R=17 No._Of_Project_2
//     // S=18 No._Of_Current_Project_2
//     // T=19 Blank
//     // U=20 Blank
//     // V=21 Estimated_Area/Qty_3
//     // W=22 Unit_3
//     // X=23 Rate_3
//     // Y=24 Total_Value_3
//     // Z=25 Quotation_No._3
//     // AA=26 Quotation_Pdf_Url_3
//     // AB=27 Actual_3
//     // AC=28 Status_3
//     // AD=29 Remark_3

//    const filteredData = rows
//   .filter((row) => {
//     const uid = (row[1] || '').toString().trim();
//     const statusRaw = (row[28] || '').toString().trim(); // AC = Status_3
//     const s = statusRaw.toLowerCase();

//     if (!uid) return false;

//     // Approved / Reject → fetch MAT karo
//     if (
//       s === 'reject' ||
//       s === 'rejected' ||
//       s === 'approved'
//     ) {
//       return false;
//     }

//     // Sirf Status_3 EMPTY (Pending)
//     return statusRaw === '';
//   })
//       .map((row) => ({
//         timestamp: (row[0] || '').toString(),
//         uid: (row[1] || '').toString(),

//         projectName: (row[2] || '').toString(),
//         projectLocation: (row[3] || '').toString(),
//         projectType: (row[4] || '').toString(),
//         workCategory: (row[5] || '').toString(),
//         workDescription: (row[6] || '').toString(),
//         remark1: (row[7] || '').toString(),

//         contractorName: (row[11] || '').toString(),
//         firmName: (row[12] || '').toString(),
//         contractorContact: (row[13] || '').toString(),
//         contractorType: (row[14] || '').toString(),
//         gstCertificate: (row[15] || '').toString(),
//         basicTurnOver: (row[16] || '').toString(),
//         noOfProject: (row[17] || '').toString(),
//         noOfCurrentProject: (row[18] || '').toString(),

//         estimatedQty: (row[21] || '').toString(),
//         unit: (row[22] || '').toString(),
//         rate: (row[23] || '').toString(),
//         totalValue: (row[24] || '').toString(),
//         quotationNo: (row[25] || '').toString(),
//         quotationPdfUrl: (row[26] || '').toString(),

//         actual3: (row[27] || '').toString(),
//         status3: (row[28] || '').toString(),
//         remark3: (row[29] || '').toString(),
//       }));

//     res.json({
//       success: true,
//       data: filteredData,
//       total: filteredData.length,
//     });
//   } catch (error) {
//     console.error('GET /Approval_For_Meeting:', error.message);
//     res.status(500).json({
//       success: false,
//       error: 'Failed to fetch data',
//     });
//   }
// });

// // =====================================================
// // POST: Update AB–AD
// // AB = Actual_3 auto current IST datetime
// // AC = Status_3 Approved / Reject
// // AD = Remark_3
// // =====================================================
// router.post('/Post_Approval_For_Meeting', async (req, res) => {
//   try {
//     const { uid, status3, remark3 } = req.body;

//     if (!uid) {
//       return res.status(400).json({
//         success: false,
//         error: 'UID is required',
//       });
//     }

//     if (!status3 || !['Approved', 'Reject'].includes(status3)) {
//       return res.status(400).json({
//         success: false,
//         error: 'status3 must be Approved or Reject',
//       });
//     }

//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId: workSpredSheetIdContractorSelection,
//       range: 'Contractor_Selection_FMS!A7:AD',
//     });

//     const data = response.data.values || [];

//     let targetRowIndex = -1;

//     // data[0] header row 7 hai
//     // data[1] sheet row 8 hai
//     for (let i = 1; i < data.length; i++) {
//       const rowUid = (data[i][1] || '').toString().trim();

//       if (rowUid === uid.toString().trim()) {
//         targetRowIndex = i + 7;
//         break;
//       }
//     }

//     if (targetRowIndex === -1) {
//       return res.status(404).json({
//         success: false,
//         error: 'UID not found',
//       });
//     }

//     const actual3 = getISTTimestamp();

//     const updateRange = `Contractor_Selection_FMS!AB${targetRowIndex}:AD${targetRowIndex}`;
//     const updateValues = [
//       [
//         actual3,          // AB = Actual_3
//         status3,          // AC = Status_3
//         remark3 || '',    // AD = Remark_3
//       ],
//     ];

//     await sheets.spreadsheets.values.update({
//       spreadsheetId: workSpredSheetIdContractorSelection,
//       range: updateRange,
//       valueInputOption: 'USER_ENTERED',
//       resource: { values: updateValues },
//     });

//     res.json({
//       success: true,
//       message: 'Approval data updated successfully',
//       data: {
//         uid,
//         actual3,
//         status3,
//         remark3: remark3 || '',
//       },
//     });
//   } catch (error) {
//     console.error('POST /Post_Approval_For_Meeting:', error.message);
//     res.status(500).json({
//       success: false,
//       error: 'Failed to update data',
//     });
//   }
// });

// module.exports = router;





const express = require('express');
const { sheets, workSpredSheetIdContractorSelection } = require('../../config/googleSheet');

const router = express.Router();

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
  RATE: 21,                   // V  Rate_3 (contractor ka quoted rate)
  TOTAL_VALUE: 22,            // W  Total_Value_3
  QUOTATION_NO: 23,           // X  Quotation_No._3
  QUOTATION_PDF_URL: 24,      // Y  Quotation_Pdf_Url_3
  ACTUAL_3: 25,               // Z  Actual_3 (auto datetime)
  STATUS_3: 26,               // AA Status_3
  APPROVAL_RATE_3: 27,        // AB Rate_3 (approval ke time final rate)
  APPROVAL_TOTAL_3: 28,       // AC Total_Value_3 (Qty × final rate)
  REMARK_3: 29,               // AD Remark_3
};

// IST Timestamp → DD/MM/YYYY HH:mm:ss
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
// "1,60,378.00" jaisi formatted value ko number banao
const toNum = (v) => {
  const n = parseFloat(str(v).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : NaN;
};

// =====================================================
// GET: Sirf Pending rows (AA Status_3 empty)
// =====================================================
router.get('/Approval_For_Meeting', async (req, res) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: workSpredSheetIdContractorSelection,
      range: `${SHEET_NAME}!A${HEADER_ROW}:AD`,
    });

    let rows = response.data.values || [];
    if (rows.length > 0) rows = rows.slice(1); // header skip

    const filteredData = rows
      .filter((row) => {
        const uid = str(row[COL.UID]).trim();
        const status = str(row[COL.STATUS_3]).trim();
        return uid && status === ''; // Approved / Reject wali nahi aayengi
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
      }));

    res.json({ success: true, data: filteredData, total: filteredData.length });
  } catch (error) {
    console.error('GET /Approval_For_Meeting:', error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch data' });
  }
});

// =====================================================
// POST: Update Z–AD
// Z  = Actual_3       (auto IST datetime)
// AA = Status_3       (Approved / Reject)
// AB = Rate_3         (final rate)
// AC = Total_Value_3  (Qty × Rate — server pe calculate)
// AD = Remark_3
// =====================================================
router.post('/Post_Approval_For_Meeting', async (req, res) => {
  try {
    const { uid, status3, rate3, remark3 } = req.body;

    if (!uid) {
      return res.status(400).json({ success: false, error: 'UID is required' });
    }

    if (!status3 || !['Approved', 'Reject'].includes(status3)) {
      return res.status(400).json({ success: false, error: 'status3 must be Approved or Reject' });
    }

    const rateNum = toNum(rate3);
    const hasRate = str(rate3).trim() !== '';
    if (status3 === 'Approved' && (!hasRate || !(rateNum > 0))) {
      return res.status(400).json({ success: false, error: 'Approved ke liye valid Rate required hai' });
    }
    if (hasRate && !(rateNum > 0)) {
      return res.status(400).json({ success: false, error: 'Rate valid number hona chahiye' });
    }

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: workSpredSheetIdContractorSelection,
      range: `${SHEET_NAME}!A${HEADER_ROW}:AD`,
    });

    const data = response.data.values || [];

    // data[0] = header (row 7), data[1] = row 8 ...
    let targetRowIndex = -1;
    let targetRow = null;
    for (let i = 1; i < data.length; i++) {
      if (str(data[i][COL.UID]).trim() === str(uid).trim()) {
        targetRowIndex = i + HEADER_ROW;
        targetRow = data[i];
        break;
      }
    }

    if (targetRowIndex === -1) {
      return res.status(404).json({ success: false, error: 'UID not found' });
    }

    // Total = sheet ki Qty × final Rate
    let total3 = '';
    if (hasRate) {
      const qty = toNum(targetRow[COL.EST_AREA_QTY]);
      total3 = Number.isFinite(qty) ? (qty * rateNum).toFixed(2) : '';
    }

    const actual3 = getISTTimestamp();

    await sheets.spreadsheets.values.update({
      spreadsheetId: workSpredSheetIdContractorSelection,
      range: `${SHEET_NAME}!Z${targetRowIndex}:AD${targetRowIndex}`,
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: [[
          actual3,                       // Z  Actual_3
          status3,                       // AA Status_3
          hasRate ? rateNum : '',        // AB Rate_3
          total3,                        // AC Total_Value_3
          remark3 || '',                 // AD Remark_3
        ]],
      },
    });

    res.json({
      success: true,
      message: 'Approval data updated successfully',
      data: {
        uid,
        actual3,
        status3,
        rate3: hasRate ? rateNum : '',
        totalValue3: total3,
        remark3: remark3 || '',
      },
    });
  } catch (error) {
    console.error('POST /Post_Approval_For_Meeting:', error.message);
    res.status(500).json({ success: false, error: 'Failed to update data' });
  }
});

module.exports = router;
