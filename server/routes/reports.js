import express from 'express';
import ExcelJS from 'exceljs';
import pool from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Generate Excel Report (Admin only)
router.post('/generate-excel', requireAdmin, async (req, res) => {
    try {
        const {
            search_name,
            id_status_filter,
            min_shares,
            max_shares,
            sales_user_id,
            transaction_status,
            start_date,
            end_date
        } = req.body || {};

        const [settingsRows] = await pool.query('SELECT * FROM company_settings WHERE id = 1');
        const settings = settingsRows[0];

        // 1. Fetch Shareholders data with filters
        let shQuery = `
            SELECT s.*, 
                   (s.current_shares / ? * 100) AS ownership_percentage,
                   (s.current_shares * ?) AS current_total_value
            FROM shareholders s
            WHERE 1=1
        `;
        let shParams = [settings.total_shares, settings.share_price];

        if (search_name) {
            shQuery += ' AND (s.full_name LIKE ? OR s.phone LIKE ? OR s.national_id LIKE ?)';
            const likeStr = `%${search_name}%`;
            shParams.push(likeStr, likeStr, likeStr);
        }
        if (min_shares !== undefined && min_shares !== '') {
            shQuery += ' AND s.current_shares >= ?';
            shParams.push(Number(min_shares));
        }
        if (max_shares !== undefined && max_shares !== '') {
            shQuery += ' AND s.current_shares <= ?';
            shParams.push(Number(max_shares));
        }

        shQuery += ' ORDER BY s.created_at DESC';
        const [shareholders] = await pool.query(shQuery, shParams);

        // Evaluate ID Statuses for shareholders
        const evaluatedShareholders = shareholders.map(sh => {
            const today = new Date();
            const expDate = new Date(sh.id_expiration_date);
            const diffTime = expDate - today;
            const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            let status = 'VALID';
            if (daysRemaining < 0) {
                status = 'EXPIRED';
            } else if (daysRemaining <= 30) {
                status = 'EXPIRING SOON';
            }
            return { ...sh, id_status: status, days_remaining: daysRemaining };
        });

        // Filter by ID status if requested
        let filteredShareholders = evaluatedShareholders;
        if (id_status_filter && id_status_filter !== 'ALL') {
            filteredShareholders = evaluatedShareholders.filter(sh => sh.id_status === id_status_filter);
        }

        // 2. Fetch Transactions data with filters
        let txQuery = `
            SELECT t.*, sh.full_name as shareholder_name, sh.national_id, u.username as sales_username
            FROM share_transactions t
            JOIN shareholders sh ON t.shareholder_id = sh.id
            LEFT JOIN users u ON t.sales_user_id = u.id
            WHERE 1=1
        `;
        let txParams = [];

        if (transaction_status && transaction_status !== 'ALL') {
            txQuery += ' AND t.status = ?';
            txParams.push(transaction_status);
        }
        if (sales_user_id) {
            txQuery += ' AND t.sales_user_id = ?';
            txParams.push(sales_user_id);
        }
        if (start_date) {
            txQuery += ' AND t.created_at >= ?';
            txParams.push(start_date);
        }
        if (end_date) {
            txQuery += ' AND t.created_at <= ?';
            txParams.push(end_date + ' 23:59:59');
        }

        txQuery += ' ORDER BY t.created_at DESC';
        const [transactions] = await pool.query(txQuery, txParams);

        // Create Workbook using ExcelJS
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'Shareholder Management System';
        workbook.created = new Date();

        const headerStyle = {
            font: { bold: true, color: { argb: 'FFFFFF' } },
            fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: '1F2937' } },
            alignment: { horizontal: 'center', vertical: 'middle' }
        };

        // --- SHEET 1: Shareholders ---
        const wsShareholders = workbook.addWorkbook ? workbook.addWorksheet('المساهمون') : workbook.addWorksheet('المساهمون');
        wsShareholders.views = [{ rightToLeft: true }];
        wsShareholders.columns = [
            { header: 'الاسم الكامل', key: 'full_name', width: 25 },
            { header: 'رقم الهاتف', key: 'phone', width: 18 },
            { header: 'الرقم القومي', key: 'national_id', width: 20 },
            { header: 'تاريخ انتهاء البطاقة', key: 'id_expiration_date', width: 18 },
            { header: 'حالة البطاقة', key: 'id_status', width: 15 },
            { header: 'الأسهم الحالية', key: 'current_shares', width: 15 },
            { header: 'إجمالي أسهم الشركة', key: 'total_company_shares', width: 18 },
            { header: 'سعر السهم الحالي', key: 'share_price', width: 18 },
            { header: 'إجمالي قيمة الأسهم', key: 'current_total_value', width: 20 },
            { header: 'نسبة الملكية (%)', key: 'ownership_percentage', width: 15 },
            { header: 'تاريخ الاستثمار الأول', key: 'first_investment_date', width: 20 },
            { header: 'تاريخ آخر معاملة', key: 'last_transaction_date', width: 20 }
        ];

        wsShareholders.getRow(1).eachCell(cell => {
            cell.font = headerStyle.font;
            cell.fill = headerStyle.fill;
            cell.alignment = headerStyle.alignment;
        });
        wsShareholders.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: wsShareholders.columns.length } };

        filteredShareholders.forEach(sh => {
            wsShareholders.addRow({
                full_name: sh.full_name,
                phone: sh.phone,
                national_id: sh.national_id,
                id_expiration_date: sh.id_expiration_date ? sh.id_expiration_date.toISOString().split('T')[0] : '',
                id_status: sh.id_status === 'VALID' ? 'سارية' : sh.id_status === 'EXPIRING SOON' ? 'توشك على الانتهاء' : 'منتهية',
                current_shares: sh.current_shares,
                total_company_shares: settings.total_shares,
                share_price: settings.share_price,
                current_total_value: sh.current_total_value,
                ownership_percentage: Number(sh.ownership_percentage).toFixed(4) + '%',
                first_investment_date: sh.first_investment_date ? new Date(sh.first_investment_date).toLocaleString() : '',
                last_transaction_date: sh.last_transaction_date ? new Date(sh.last_transaction_date).toLocaleString() : ''
            });
        });

        // --- SHEET 2: Expired / Expiring IDs ---
        const expiredExpiringList = evaluatedShareholders.filter(sh => sh.id_status === 'EXPIRED' || sh.id_status === 'EXPIRING SOON');
        const wsExpirations = workbook.addWorksheet('البطاقات المنتهية وتوشك على الانتهاء');
        wsExpirations.views = [{ rightToLeft: true }];
        wsExpirations.columns = [
            { header: 'الاسم الكامل', key: 'full_name', width: 25 },
            { header: 'رقم الهاتف', key: 'phone', width: 18 },
            { header: 'الرقم القومي', key: 'national_id', width: 20 },
            { header: 'تاريخ انتهاء البطاقة', key: 'id_expiration_date', width: 18 },
            { header: 'حالة البطاقة', key: 'id_status', width: 18 },
            { header: 'الأسهم الحالية', key: 'current_shares', width: 15 },
            { header: 'نسبة الملكية (%)', key: 'ownership_percentage', width: 15 },
            { header: 'قيمة الاستثمار', key: 'current_total_value', width: 20 }
        ];

        wsExpirations.getRow(1).eachCell(cell => {
            cell.font = headerStyle.font;
            cell.fill = headerStyle.fill;
            cell.alignment = headerStyle.alignment;
        });
        wsExpirations.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: wsExpirations.columns.length } };

        expiredExpiringList.forEach(sh => {
            wsExpirations.addRow({
                full_name: sh.full_name,
                phone: sh.phone,
                national_id: sh.national_id,
                id_expiration_date: sh.id_expiration_date ? sh.id_expiration_date.toISOString().split('T')[0] : '',
                id_status: sh.id_status === 'EXPIRING SOON' ? 'توشك على الانتهاء (<=30 يوم)' : 'منتهية الصلاحية',
                current_shares: sh.current_shares,
                ownership_percentage: Number(sh.ownership_percentage).toFixed(4) + '%',
                current_total_value: sh.current_total_value
            });
        });

        // --- SHEET 3: Transactions ---
        const wsTransactions = workbook.addWorksheet('المعاملات والسجلات');
        wsTransactions.views = [{ rightToLeft: true }];
        wsTransactions.columns = [
            { header: 'معرف المعاملة', key: 'id', width: 12 },
            { header: 'المساهم / العميل', key: 'shareholder_name', width: 25 },
            { header: 'الرقم القومي', key: 'national_id', width: 20 },
            { header: 'موظف المبيعات', key: 'sales_username', width: 18 },
            { header: 'الأسهم المضافة', key: 'shares_added', width: 15 },
            { header: 'سعر الشراء (تاريخ المعاملة)', key: 'purchase_price', width: 22 },
            { header: 'سعر السهم الحالي', key: 'current_price_at_transaction', width: 18 },
            { header: 'المبلغ قبل الرسوم', key: 'amount_before_fee', width: 18 },
            { header: 'المصاريف الادارية (%)', key: 'fee_percentage', width: 15 },
            { header: 'قيمة الرسوم', key: 'fee_amount', width: 15 },
            { header: 'المبلغ النهائي', key: 'final_amount', width: 18 },
            { header: 'نوع المعاملة', key: 'transaction_type', width: 18 },
            { header: 'الحالة', key: 'status', width: 15 },
            { header: 'التاريخ والوقت', key: 'created_at', width: 20 }
        ];

        wsTransactions.getRow(1).eachCell(cell => {
            cell.font = headerStyle.font;
            cell.fill = headerStyle.fill;
            cell.alignment = headerStyle.alignment;
        });
        wsTransactions.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: wsTransactions.columns.length } };

        transactions.forEach(tx => {
            wsTransactions.addRow({
                id: tx.id,
                shareholder_name: tx.shareholder_name,
                national_id: tx.national_id,
                sales_username: tx.sales_username || 'مدير النظام',
                shares_added: tx.shares_added,
                purchase_price: tx.purchase_price,
                current_price_at_transaction: tx.current_price_at_transaction,
                amount_before_fee: tx.amount_before_fee,
                fee_percentage: tx.fee_percentage + '%',
                fee_amount: tx.fee_amount,
                final_amount: tx.final_amount,
                transaction_type: tx.transaction_type === 'PURCHASE' ? 'شراء أسهم' : 'أسهم اضافية',
                status: tx.status === 'COMPLETED' ? 'مكتملة' : tx.status,
                created_at: tx.created_at ? new Date(tx.created_at).toLocaleString() : ''
            });
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="Shareholders_Report.xlsx"');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Generate excel report error:', error);
        res.status(500.0).json({ error: 'خطأ في توليد تقرير الإكسل' });
    }
});

export default router;
