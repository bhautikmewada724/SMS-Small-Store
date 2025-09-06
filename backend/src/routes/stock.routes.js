const express = require('express');
const { getStockAdjustments, createStockAdjustment } = require('../controllers/stock.controller');
const auth = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Stock
 *   description: Stock adjustment endpoints
 */

/**
 * @swagger
 * /api/stock/adjustments:
 *   get:
 *     summary: Get all stock adjustments
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *       - in: query
 *         name: product
 *         schema:
 *           type: string
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [increase, decrease]
 *     responses:
 *       200:
 *         description: Stock adjustments retrieved successfully
 */
router.get('/adjustments', auth, getStockAdjustments);

/**
 * @swagger
 * /api/stock/adjustments:
 *   post:
 *     summary: Create stock adjustment
 *     tags: [Stock]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               product:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [increase, decrease]
 *               quantity:
 *                 type: number
 *               reason:
 *                 type: string
 *             required:
 *               - product
 *               - type
 *               - quantity
 *               - reason
 *     responses:
 *       201:
 *         description: Stock adjustment created successfully
 */
router.post('/adjustments', auth, createStockAdjustment);

module.exports = router;
