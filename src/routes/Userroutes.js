
import express from "express";
import { upload } from "../config/Cloudinary.js";
import Authmiddleware from "../middlewares/Authmiddleware.js";

import {
    DeactivateInactiveUsers,
    Deleteaccount,
    Loginapi,
    myprofile,
    Regiterapi,
    singleprofiledata,
    Updatemyprofile,
    Logout,
    updatepassword
} from "../controllers/Usercontroller.js";

import Ratelimit from "../middlewares/Ratelimit.js";

const Authrouter = express.Router();

/**
 * @swagger
 * /api/auth/v1/register:
 *   post:
 *     summary: User Registration
 *     description: Register a new user account with an optional profile picture.
 *     tags:
 *       - User Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *               - role
 *             properties:
 *               name:
 *                 type: string
 *                 example: Prashanth
 *               email:
 *                 type: string
 *                 example: user@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: User@12345
 *               role:
 *                 type: string
 *                 enum: [user, admin, vendor]
 *                 example: user
 *               is_active:
 *                 type: boolean
 *                 example: true
 *               profile_pic:
 *                 type: string
 *                 format: binary
 *                 description: Optional profile picture (maximum 5 MB).
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Invalid input or user already exists
 *       500:
 *         description: Internal server error
 */
Authrouter.post(
    "/register",
    Ratelimit(
        60 * 1000,
        5,
        5 * 60 * 1000
    ),
    upload.single("profile_pic"),
    Regiterapi
);

/**
 * @swagger
 * /api/auth/v1/login:
 *   post:
 *     summary: User Login
 *     description: Login using registered email, password and role.
 *     tags:
 *       - User Authentication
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
 *                 example: user@gmail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: User@12345
 *               role:
 *                 type: string
 *                 enum: [user, admin, vendor, delivery]
 *                 example: user
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Invalid input or password
 *       403:
 *         description: Role mismatch
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
Authrouter.post(
    "/login",
    Ratelimit(
        60 * 1000,
        5,
        5 * 60 * 1000
    ),
    Loginapi
);

/**
 * @swagger
 * /api/auth/v1/logout:
 *   post:
 *     summary: User Logout
 *     description: Invalidate the JWT token by adding it to the blacklist.
 *     tags:
 *       - User Authentication
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 example: your_jwt_token
 *     responses:
 *       200:
 *         description: Logout successful
 *       400:
 *         description: Token is required
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
Authrouter.post(
    "/logout",
    Authmiddleware,
    Logout
);


/**
 * @swagger
 * /api/auth/v1/myprofile:
 *   get:
 *     summary: Get the authenticated user's profile
 *     tags:
 *       - User Profile
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *       401:
 *         description: Missing, invalid, or expired token
 *       404:
 *         description: User not found
 */
Authrouter.get(
    "/myprofile",
    Ratelimit(60 * 1000, 10, 5 * 60 * 1000),
    Authmiddleware,
    myprofile
);

/**
 * @swagger
 * /api/auth/v1/profile/{id}:
 *   get:
 *     summary: Get a user profile by ID
 *     tags:
 *       - User Profile
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User's MongoDB document ID
 *     responses:
 *       200:
 *         description: Profile retrieved successfully
 *       401:
 *         description: Missing, invalid, or expired token
 *       404:
 *         description: User not found
 */
Authrouter.get(
    "/profile/:id",
    Ratelimit(60 * 1000, 20, 5 * 60 * 1000),
    Authmiddleware,
    singleprofiledata
);

/**
 * @swagger
 * /api/auth/v1/profile/{id}:
 *   put:
 *     summary: Update the authenticated user's profile
 *     description: Updates the authenticated user's profile. Send at least one supported field; profile picture is optional.
 *     tags:
 *       - User Profile
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID path segment required by this route
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Prashanth
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *               date_of_birth:
 *                 type: string
 *                 format: date
 *                 example: "1998-06-15"
 *               gender:
 *                 type: string
 *                 enum: [male, female, other]
 *               profile_pic:
 *                 type: string
 *                 format: binary
 *                 description: JPG, PNG, WEBP, or GIF image up to 5 MB
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Invalid fields or no fields provided
 *       401:
 *         description: Missing, invalid, or expired token
 *       404:
 *         description: User not found
 *       409:
 *         description: Phone number is already in use
 */
Authrouter.put(
    "/profile/:id",
    Ratelimit(60 * 1000, 15, 5 * 60 * 1000),
    Authmiddleware,
    upload.single("profile_pic"),
    Updatemyprofile
);

/**
 * @swagger
 * /api/auth/v1/inactive-users:
 *   patch:
 *     summary: Deactivate inactive users
 *     description: Deactivates active accounts created more than three months ago.
 *     tags:
 *       - User Profile
 *     responses:
 *       200:
 *         description: Inactive users processed successfully
 *       500:
 *         description: Internal server error
 */
Authrouter.patch(
    "/inactive-users",
    Ratelimit(60 * 1000, 5, 5 * 60 * 1000),
    DeactivateInactiveUsers
);

/**
 * @swagger
 * /api/auth/v1/reset-password:
 *   post:
 *     summary: Change the authenticated user's password
 *     tags:
 *       - User Password
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - password
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: Must include uppercase, lowercase, number, and symbol
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Missing or invalid password, or current password does not match
 *       401:
 *         description: Missing, invalid, or expired token
 *       404:
 *         description: User not found
 */
Authrouter.post(
    "/reset-password",
    Ratelimit(60 * 1000, 5, 5 * 60 * 1000),
    Authmiddleware,
    updatepassword
);

/**
 * @swagger
 * /api/auth/v1/account/{id}:
 *   delete:
 *     summary: Delete a user account
 *     description: The account owner or an admin can delete the account. The request must confirm deletion with the exact value DELETE.
 *     tags:
 *       - User Profile
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User's MongoDB document ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - confirm
 *             properties:
 *               confirm:
 *                 type: string
 *                 enum: [DELETE]
 *                 example: DELETE
 *     responses:
 *       200:
 *         description: Account deleted successfully
 *       400:
 *         description: Deletion confirmation is missing or invalid
 *       401:
 *         description: Missing, invalid, or expired token
 *       403:
 *         description: User is not permitted to delete this account
 *       404:
 *         description: User not found
 */
Authrouter.delete(
    "/account/:id",
    Ratelimit(60 * 1000, 2, 5 * 60 * 1000),
    Authmiddleware,
    Deleteaccount
);

export default Authrouter;
