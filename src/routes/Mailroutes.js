import express from "express";
import { changepassword, sendOTPforgot, VerifyForgotOTP, sendRegisterOTP, verifyRegisterOTP } from "../controllers/Mailcontroller.js";
import Ratelimit from "../middlewares/Ratelimit.js";
import Authmiddleware from "../middlewares/Authmiddleware.js";

const Mailrouter = express.Router();

/**
 * @swagger
 * /api/auth/mail/register/send-otp:
 *   post:
 *     summary: Send an OTP to register an account
 *     description: Starts OTP registration for user, admin, vendor, or delivery roles. The OTP expires after 10 minutes.
 *     tags:
 *       - Account Verification & Recovery
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password, role]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Prashanth
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 description: Must include uppercase, lowercase, number, and symbol; at least 8 characters
 *               role:
 *                 type: string
 *                 enum: [user, admin, vendor, delivery]
 *     responses:
 *       200:
 *         description: Registration OTP sent
 *       400:
 *         description: Invalid input or an account already exists
 *       500:
 *         description: Unable to send OTP
 */
Mailrouter.post("/register/send-otp", Ratelimit(
    60 * 1000,      // 1 minute window
    5,              // 5 attempts
    5 * 60 * 1000   // 5 minute cooldown
), sendRegisterOTP);

/**
 * @swagger
 * /api/auth/mail/register/verify-otp:
 *   post:
 *     summary: Verify registration OTP and create an account
 *     tags:
 *       - Account Verification & Recovery
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, otp]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@gmail.com
 *               otp:
 *                 type: string
 *                 minLength: 6
 *                 maxLength: 6
 *                 example: "123456"
 *     responses:
 *       201:
 *         description: Account created; response includes account data and an authentication token
 *       400:
 *         description: Missing, invalid, or expired OTP, or no pending registration
 *       500:
 *         description: Internal server error
 */
Mailrouter.post("/register/verify-otp", Ratelimit(
    60 * 1000,      // 1 minute window
    5,              // 5 attempts
    5 * 60 * 1000   // 5 minute cooldown
), verifyRegisterOTP);

/**
 * @swagger
 * /api/auth/mail/send-otp:
 *   post:
 *     summary: Send a password-recovery OTP
 *     description: Sends an OTP to the email address matching the supplied account role. The OTP expires after 5 minutes.
 *     tags:
 *       - Account Verification & Recovery
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, role]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@gmail.com
 *               role:
 *                 type: string
 *                 enum: [user, admin, vendor, delivery]
 *     responses:
 *       200:
 *         description: Recovery OTP sent
 *       400:
 *         description: Invalid email or role
 *       404:
 *         description: Account not found
 *       500:
 *         description: Unable to send OTP
 */
Mailrouter.post("/send-otp", Ratelimit(
    60 * 1000,      // 1 minute window
    5,              // 5 attempts
    5 * 60 * 1000   // 5 minute cooldown
), sendOTPforgot);

/**
 * @swagger
 * /api/auth/mail/verify-otp:
 *   post:
 *     summary: Verify a password-recovery OTP
 *     description: On success, returns a bearer token for the password-change endpoint.
 *     tags:
 *       - Account Verification & Recovery
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, role, otp]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@gmail.com
 *               role:
 *                 type: string
 *                 enum: [user, admin, vendor, delivery]
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: OTP verified; response includes a bearer token
 *       400:
 *         description: Invalid, expired, or unrequested OTP
 *       404:
 *         description: Account not found
 *       500:
 *         description: Internal server error
 */
Mailrouter.post("/verify-otp", Ratelimit(
    60 * 1000,      // 1 minute window
    5,              // 5 attempts
    5 * 60 * 1000   // 5 minute cooldown
), VerifyForgotOTP);

/**
 * @swagger
 * /api/auth/mail/change-password:
 *   patch:
 *     summary: Change password using a verified recovery token
 *     description: A currentPassword is optional; when supplied, it must match the existing password.
 *     tags:
 *       - Account Verification & Recovery
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [password]
 *             properties:
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: Must include uppercase, lowercase, number, and symbol
 *               currentPassword:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Invalid password or current password
 *       401:
 *         description: Missing, invalid, or expired token
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
Mailrouter.patch("/change-password", Ratelimit(
    60 * 1000,      // 1 minute window
    5,              // 5 attempts
    5 * 60 * 1000   // 5 minute cooldown
), Authmiddleware, changepassword);


export default Mailrouter;
