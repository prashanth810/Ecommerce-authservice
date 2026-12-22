
import swaggerJsdoc from "swagger-jsdoc";
import path from "path";
import { fileURLToPath } from "url";
import Envs from "../utils/Envs.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const localServerUrl = `http://localhost:${Envs.PORT || 2000}`;
const publicServerUrl = process.env.SWAGGER_SERVER_URL
    || process.env.RENDER_EXTERNAL_URL
    || "https://ecommerce-authservice.onrender.com";
const isDeployed = Boolean(
    process.env.SWAGGER_SERVER_URL
    || process.env.RENDER_EXTERNAL_URL
    || process.env.NODE_ENV === "production"
);
const servers = isDeployed
    ? [
        { url: publicServerUrl, description: "Deployed Authservice" },
        { url: localServerUrl, description: "Local Development Server" },
    ]
    : [
        { url: localServerUrl, description: "Local Development Server" },
        { url: publicServerUrl, description: "Deployed Authservice" },
    ];

const options = {
    definition: {
        openapi: "3.0.0",

        info: {
            title: "Authentication Microservice API",
            version: "1.0.0",
            description: "Swagger documentation for User and Vendor Authentication APIs",
        },

        servers,

        // JWT Authentication
        components: {
            securitySchemes: {
                BearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                    description: "Enter your JWT token",
                },
            },

            schemas: {
                ApiResponse: {
                    type: "object",
                    properties: {
                        success: {
                            type: "boolean",
                            example: true,
                        },
                        message: {
                            type: "string",
                            example: "Operation successful",
                        },
                    },
                },
            },
        },

        tags: [
            {
                name: "User Authentication",
                description: "User registration, login, and logout APIs",
            },
            {
                name: "Vendor Authentication",
                description: "Vendor registration and login APIs",
            },
            {
                name: "Account Verification & Recovery",
                description: "Email OTP registration and password recovery for supported account roles",
            },
            {
                name: "User Profile",
                description: "Authenticated user profile and account management APIs",
            },
            {
                name: "User Password",
                description: "Authenticated user password management APIs",
            },
            {
                name: "Service Status",
                description: "Service and dependency health checks",
            },
        ],
    },

    // Read Swagger comments from route files
    apis: [
        path.join(__dirname, "../routes/*.js").replace(/\\/g, "/"),
        path.join(__dirname, "../health/*.js").replace(/\\/g, "/"),
        path.join(__dirname, "../App.js").replace(/\\/g, "/"),
    ],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
