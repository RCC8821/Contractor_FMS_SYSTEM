// const express = require('express');
// const { sheets, spreadsheetId } = require('../../config/googleSheet'); // Adjust path as per your config
// const router = express.Router();

// // ─── 1. GET /api/sd-amount ──────────────────────────────
// router.get('/sd-amount', async (req, res) => {
//   try {
//     const response = await sheets.spreadsheets.values.get({
//       spreadsheetId,
//       range: 'Contractor_SD_Amount!A:AB',
//     });

//     const rows = response.data.values || [];

//     if (rows.length <= 1) {
//       return res.json({
//         success: true,
//         count: 0,
//         data: [],
//         uniqueVendors: [],
//         uniqueSites: [],
//       });
//     }

//     const processedData = [];
//     const vendorSeen = new Set();
//     const siteSeen = new Set();
//     const uniqueVendors = [];
//     const uniqueSites = [];

//     // Row 1 Header chhod kar loop chala rahe hain (Index 1 = Sheet Row 2)
//     for (let i = 1; i < rows.length; i++) {
//       const row = rows[i] || [];

//       const date = row[0] ? String(row[0]).trim() : '';               // Col A
//       const siteName = row[1] ? String(row[1]).trim() : '';           // Col B (Project_Name_5)
//       const contractorName = row[2] ? String(row[2]).trim() : '';     // Col C (Contractor_Firm_Name_5)
//       const vendorType = row[3] ? String(row[3]).trim() : '';         // Col D
//       const rccBillNo = row[4] ? String(row[4]).trim() : '';          // Col E (Rcc Bill No)
//       const billDate = row[5] ? String(row[5]).trim() : '';           // Col F (Bill_Date_5)
//       const rccSummaryNo = row[6] ? String(row[6]).trim() : '';       // Col G (Rcc_Summary_Sheet_No_3)
//       const sdAmountRaw = row[7] ? String(row[7]).trim() : '0';       // Col H (SD_AMOUNT_5)
//       const actualTime = row[18] ? String(row[18]).trim() : '';       // Col S (Actual_Time)
//       const status = row[19] ? String(row[19]).trim() : '';           // Col T (Status)

//       // 🔍 Filter 1: Row me actual data hona chahiye
//       const hasData =
//         siteName !== '' || contractorName !== '' || rccBillNo !== '' || (sdAmountRaw !== '' && parseFloat(sdAmountRaw.replace(/,/g, '')) > 0);

//       // 🔍 Filter 2: Status "Done" NAHI hona chahiye
//       const isPending = status.toLowerCase() !== 'done';

//       if (hasData && isPending) {
//         const numericSdAmount = parseFloat(sdAmountRaw.replace(/,/g, '')) || 0;

//         const record = {
//           rowIndex: i + 1, // Google Sheet ka row number (1-based)
//           date,
//           siteName,
//           contractorName,
//           vendorType,
//           rccBillNo,
//           billDate,
//           rccSummaryNo,
//           sdAmount: numericSdAmount,
//           actualTime,
//           status,
//         };

//         processedData.push(record);

//         // Unique Vendors & Sites Dropdown ke liye collect kar rahe hain
//         if (contractorName && !vendorSeen.has(contractorName)) {
//           vendorSeen.add(contractorName);
//           uniqueVendors.push({ vendorFirmName: contractorName });
//         }
//         if (siteName && !siteSeen.has(siteName)) {
//           siteSeen.add(siteName);
//           uniqueSites.push({ siteName });
//         }
//       }
//     }

//     console.log(`[SD_Amount GET] Pending Records: ${processedData.length}`);

//     res.json({
//       success: true,
//       count: processedData.length,
//       data: processedData,
//       uniqueVendors,
//       uniqueSites,
//     });
//   } catch (error) {
//     console.error('Error in GET /sd-amount:', error);
//     res.status(500).json({ success: false, error: error.message });
//   }
// });

// // ─── 2. POST /api/Update-SD-Amount ──────────────────────────────
// router.post('/Update-SD-Amount', async (req, res) => {
//   try {
//     const paymentDataArray = req.body;

//     if (!Array.isArray(paymentDataArray) || paymentDataArray.length === 0) {
//       return res.status(400).json({ success: false, error: 'Empty array provided.' });
//     }

//     const now = new Date().toLocaleString('en-IN', {
//       timeZone: 'Asia/Kolkata',
//       day: '2-digit',
//       month: '2-digit',
//       year: 'numeric',
//       hour: '2-digit',
//       minute: '2-digit',
//       second: '2-digit',
//       hour12: false,
//     }).replace(',', '');

//     const updates = [];

//     for (const item of paymentDataArray) {
//       const {
//         rowIndex,
//         payableAmount = 0,
//         paidAmount = 0,
//         balanceAmount = 0,
//         bankDetails = '',
//         paymentMode = '',
//         paymentDetails = '',
//         paymentDate = '',
//         grandTotal = 0,
//       } = item;

//       if (!rowIndex) continue;

//       // Col S se AB tak data write ho raha hai
//       // S: Actual_Time | T: Status ("Done") | U: PAYBLE_AMOUNT_8 | V: PAID_AMOUNT_8 | W: BALANCE_AMOUNT_8
//       // X: BANK_DETAILS_8 | Y: PAYMENT_MODE_8 | Z: PAYMENT_DETAILS_8 | AA: PAYMENT DATE_8 | AB: GRAND_TOTAL
//       updates.push({
//         range: `Contractor_SD_Amount!S${rowIndex}:AB${rowIndex}`,
//         values: [
//           [
//             now,                        // Col S (Actual_Time)
//             'Done',                     // Col T (Status)
//             payableAmount.toString(),   // Col U (PAYBLE_AMOUNT_8)
//             paidAmount.toString(),      // Col V (PAID_AMOUNT_8)
//             balanceAmount.toString(),   // Col W (BALANCE_AMOUNT_8)
//             bankDetails,                // Col X (BANK_DETAILS_8)
//             paymentMode,                // Col Y (PAYMENT_MODE_8)
//             paymentDetails,             // Col Z (PAYMENT_DETAILS_8)
//             paymentDate,                // Col AA (PAYMENT DATE_8)
//             grandTotal.toString(),      // Col AB (GRAND_TOTAL)
//           ],
//         ],
//       });
//     }

//     if (updates.length > 0) {
//       const batchResult = await sheets.spreadsheets.values.batchUpdate({
//         spreadsheetId,
//         resource: {
//           valueInputOption: 'USER_ENTERED',
//           data: updates,
//         },
//       });

//       console.log(`[SD_Amount Update] Rows Updated: ${updates.length}, Cells: ${batchResult.data.totalUpdatedCells || 0}`);
//     }

//     res.json({
//       success: true,
//       updatedCount: updates.length,
//       message: 'Contractor SD Amount payments updated successfully in Google Sheet.',
//     });
//   } catch (error) {
//     console.error('Error in /Update-SD-Amount:', error);
//     res.status(500).json({ success: false, error: error.message });
//   }
// });

// module.exports = router;







const express = require('express');
const { sheets, spreadsheetId } = require('../../config/googleSheet');
const router = express.Router();

// ─── 1. GET /api/sd-amount ──────────────────────────────
router.get('/sd-amount', async (req, res) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: 'Contractor_SD_Amount!A:AB',
    });

    const rows = response.data.values || [];

    if (rows.length <= 1) {
      return res.json({
        success: true,
        count: 0,
        data: [],
        uniqueVendors: [],
        uniqueSites: [],
      });
    }

    const processedData = [];
    const vendorSeen = new Set();
    const siteSeen = new Set();
    const uniqueVendors = [];
    const uniqueSites = [];

    // Row 1 Header chhod kar loop (Index 1 = Sheet Row 2)
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i] || [];

      const date = row[0] ? String(row[0]).trim() : '';               // Col A
      const siteName = row[1] ? String(row[1]).trim() : '';           // Col B (Project_Name_5)
      const contractorName = row[2] ? String(row[2]).trim() : '';     // Col C (Contractor_Firm_Name_5)
      const vendorType = row[3] ? String(row[3]).trim() : '';         // Col D
      const rccBillNo = row[4] ? String(row[4]).trim() : '';          // Col E (Rcc Bill No)
      const billDate = row[5] ? String(row[5]).trim() : '';           // Col F (Bill_Date_5)
      const rccSummaryNo = row[6] ? String(row[6]).trim() : '';       // Col G (Rcc_Summary_Sheet_No_3)
      const sdAmountRaw = row[7] ? String(row[7]).trim() : '0';       // Col H (SD_AMOUNT_5)
      
      const actualTime = row[18] ? String(row[18]).trim() : '';       // Col S (Actual_Time)
      const status = row[19] ? String(row[19]).trim() : '';           // Col T (Status)
      
      const payableRaw = row[20] ? String(row[20]).trim() : '';       // Col U (PAYBLE_AMOUNT_8)
      const paidRaw = row[21] ? String(row[21]).trim() : '';          // Col V (PAID_AMOUNT_8)
      const balanceRaw = row[22] ? String(row[22]).trim() : '';       // Col W (BALANCE_AMOUNT_8)

      // 🔍 Filter 1: Row me actual data hona chahiye
      const hasData =
        siteName !== '' ||
        contractorName !== '' ||
        rccBillNo !== '' ||
        (sdAmountRaw !== '' && parseFloat(sdAmountRaw.replace(/,/g, '')) > 0);

      const totalSdAmount = parseFloat(sdAmountRaw.replace(/,/g, '')) || 0;
      
      // Payable & Paid values
      const payableNum = payableRaw !== '' ? (parseFloat(payableRaw.replace(/,/g, '')) || totalSdAmount) : totalSdAmount;
      const paidNum = paidRaw !== '' ? (parseFloat(paidRaw.replace(/,/g, '')) || 0) : 0;
      
      // Balance calculation
      let balanceNum = balanceRaw !== '' ? parseFloat(balanceRaw.replace(/,/g, '')) : (payableNum - paidNum);
      if (isNaN(balanceNum)) balanceNum = Math.max(0, payableNum - paidNum);

      // 🔍 Filter 2: FULLY PAID CHECK
      // Agar paid > 0 HAI aur balance <= 0 hai (ya paid >= payable), tabhi skip hoga.
      // Agar balance bacha hai (> 0), toh FETCH HOGA, chahe Status Done hi kyo na ho!
      const isFullyPaid = (paidNum > 0 && balanceNum <= 0) || (payableNum > 0 && paidNum >= payableNum && balanceNum <= 0);

      if (hasData && !isFullyPaid) {
        // Table me bacha hua (remaining balance) amount dikhana hai
        const currentPendingAmount = (paidNum > 0 && balanceNum > 0) ? balanceNum : totalSdAmount;

        const record = {
          rowIndex: i + 1, // Google Sheet Row Number (1-based)
          date,
          siteName,
          contractorName,
          vendorType,
          rccBillNo,
          billDate,
          rccSummaryNo,
          sdAmount: currentPendingAmount,  // Bacha hua remaining amount
          originalSdAmount: totalSdAmount, // Original total SD amount
          alreadyPayable: payableNum,
          alreadyPaid: paidNum,
          currentBalance: balanceNum,
          actualTime,
          status,
        };

        processedData.push(record);

        // Unique Vendors & Sites for Dropdowns
        if (contractorName && !vendorSeen.has(contractorName)) {
          vendorSeen.add(contractorName);
          uniqueVendors.push({ vendorFirmName: contractorName });
        }
        if (siteName && !siteSeen.has(siteName)) {
          siteSeen.add(siteName);
          uniqueSites.push({ siteName });
        }
      }
    }

    console.log(`[SD_Amount GET] Pending Records: ${processedData.length}`);

    res.json({
      success: true,
      count: processedData.length,
      data: processedData,
      uniqueVendors,
      uniqueSites,
    });
  } catch (error) {
    console.error('Error in GET /sd-amount:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ─── 2. POST /api/Update-SD-Amount ──────────────────────────────
router.post('/Update-SD-Amount', async (req, res) => {
  try {
    const paymentDataArray = req.body;

    if (!Array.isArray(paymentDataArray) || paymentDataArray.length === 0) {
      return res.status(400).json({ success: false, error: 'Empty array provided.' });
    }

    const now = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false,
    }).replace(',', '');

    const updates = [];

    for (const item of paymentDataArray) {
      const {
        rowIndex,
        payableAmount = 0,
        paidAmount = 0,
        balanceAmount = 0,
        bankDetails = '',
        paymentMode = '',
        paymentDetails = '',
        paymentDate = '',
        grandTotal = 0,
      } = item;

      if (!rowIndex) continue;

      // Col S se AB tak data update
      updates.push({
        range: `Contractor_SD_Amount!S${rowIndex}:AB${rowIndex}`,
        values: [
          [
            now,                        // Col S (Actual_Time)
            'Done',                     // Col T (Status)
            payableAmount.toString(),   // Col U (PAYBLE_AMOUNT_8)
            paidAmount.toString(),      // Col V (PAID_AMOUNT_8)
            balanceAmount.toString(),   // Col W (BALANCE_AMOUNT_8)
            bankDetails,                // Col X (BANK_DETAILS_8)
            paymentMode,                // Col Y (PAYMENT_MODE_8)
            paymentDetails,             // Col Z (PAYMENT_DETAILS_8)
            paymentDate,                // Col AA (PAYMENT DATE_8)
            grandTotal.toString(),      // Col AB (GRAND_TOTAL)
          ],
        ],
      });
    }

    if (updates.length > 0) {
      const batchResult = await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        resource: {
          valueInputOption: 'USER_ENTERED',
          data: updates,
        },
      });

      console.log(`[SD_Amount Update] Rows Updated: ${updates.length}, Cells: ${batchResult.data.totalUpdatedCells || 0}`);
    }

    res.json({
      success: true,
      updatedCount: updates.length,
      message: 'Contractor SD Amount payments updated successfully in Google Sheet.',
    });
  } catch (error) {
    console.error('Error in /Update-SD-Amount:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;