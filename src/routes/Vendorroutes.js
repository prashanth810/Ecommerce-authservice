
import express from "express";
import Authmiddleware from "../middlewares/Authmiddleware.js";
import {
    Vendoreregister,
    vendorlogin,
    getVendorApprovals,
    decideVendorApproval,
    getallvendors,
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
 *         description: Vendor application submitted for admin approval; no login token is issued
 *       400:
 *         description: Invalid input
 *       409:
 *         description: A vendor account already exists for this email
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
 *       403:
 *         description: Vendor application is pending approval or the account is inactive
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

/**
 * @swagger
 * /api/auth/v1/vendors/approvals:
 *   get:
 *     summary: List vendor applications
 *     description: Retrieve vendor applications for admin review.
 *     tags:
 *       - Vendor Authentication
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Vendor applications retrieved
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
Vendorroute.get(
    "/vendors/approvals",
    Authmiddleware,
    getVendorApprovals
);

/**
 * @swagger
 * /api/auth/v1/vendors/approvals/{id}:
 *   patch:
 *     summary: Approve or reject a vendor application
 *     tags:
 *       - Vendor Authentication
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Approved, Rejected]
 *     responses:
 *       200:
 *         description: Vendor application updated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Vendor application not found
 *       409:
 *         description: Vendor application has already been reviewed
 */
Vendorroute.patch(
    "/vendors/approvals/:id",
    Authmiddleware,
    decideVendorApproval
);


/**
 * @swagger
 * /api/auth/v1/vendor/list:
 *   get:
 *     summary: Get All Vendors
 *     description: Retrieve registered vendors, optionally filtered by status and paginated. Only admin users can access this API.
 *     tags:
 *       - Vendor Authentication
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [All, Active, Inactive, Pending Review, Rejected, Suspended]
 *           default: All
 *         description: Filter vendors by account status.
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number (10 vendors per page).
 *     responses:
 *       200:
 *         description: Vendors fetched successfully
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *       403:
 *         description: Access denied - Only admin can access
 *       400:
 *         description: Invalid status filter
 *       404:
 *         description: No vendors found
 *       500:
 *         description: Internal server error
 */
Vendorroute.get(
    "/vendor/list",
    Authmiddleware,
    getallvendors
);

export default Vendorroute;
