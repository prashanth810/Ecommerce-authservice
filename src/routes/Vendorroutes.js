
import express from "express";

import {
    Vendoreregister,
    vendorlogin
} from "../controllers/Vendorcontroller.js";

const Vendorroute = express.Router();

/**
 * @swagger
 * /api/auth/v1/vendor/register:
 *   post:
 *     summary: Vendor Registration
 *     description: Register a new vendor account.
 *     tags:
 *       - Vendor Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - store_name
 *               - Bussiness_category
 *               - email
 *               - password
 *               - role
 *             properties:
 *               name:
 *                 type: string
 *                 example: Prashanth
 *               store_name:
 *                 type: string
 *                 example: Prashanth General Store
 *               Bussiness_category:
 *                 type: string
 *                 example: Grocery
 *               email:
 *                 type: string
 *                 example: vendor@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Vendor@12345
 *               role:
 *                 type: string
 *                 enum: [vendor]
 *                 example: vendor
 *     responses:
 *       201:
 *         description: Vendor registered successfully
 *       400:
 *         description: Invalid input
 *       404:
 *         description: Vendor already exists
 *       500:
 *         description: Internal server error
 */
Vendorroute.post(
    "/vendor/register",
    Vendoreregister
);

/**
 * @swagger
 * /api/auth/v1/vendor/login:
 *   post:
 *     summary: Vendor Login
 *     description: Login using vendor email and password.
 *     tags:
 *       - Vendor Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - role
 *             properties:
 *               email:
 *                 type: string
 *                 example: vendor@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Vendor@12345
 *               role:
 *                 type: string
 *                 enum: [vendor]
 *                 example: vendor
 *     responses:
 *       200:
 *         description: Vendor login successful
 *       400:
 *         description: Invalid credentials or input
 *       404:
 *         description: Vendor not found
 *       500:
 *         description: Internal server error
 */
Vendorroute.post(
    "/vendor/login",
    vendorlogin
);

export default Vendorroute;
