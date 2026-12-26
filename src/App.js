
import express from "express";
import cors from "cors";
import morgan from "morgan";

import Envs from "./utils/Envs.js";
import ConnectionDB from "./config/ConnectionDB.js";

import Authrouter from "./routes/Userroutes.js";
import Mailrouter from "./routes/Mailroutes.js";
import Vendorroute from "./routes/Vendorroutes.js";

import startGrpcServer from "./grpc/grpcServer.js";
import healthRouter from "./health/health.routes.js";

// Swagger imports
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";

const app = express();

const PORT = Envs.PORT || 2000;

const corsOptions = {
    origin: (origin, callback) => {
        const allowedOrigins = [
            "https://livefarmering.vercel.app",
            "https://livefarmering.vercel.app/admin",
            "https://livefarmering.vercel.app/vendor",
            "http://localhost:5173",
            "http://localhost:5174",
            "http://localhost:3000",
            "http://localhost:2000",
            "http://127.0.0.1:2000",
            ...(process.env.CORS_ORIGINS || "")
                .split(",")
                .map((allowedOrigin) => allowedOrigin.trim())
                .filter(Boolean),
        ];

        callback(null, !origin || allowedOrigins.includes(origin));
    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "DELETE",
        "PATCH",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Accept",
        "Origin"
    ],

    exposedHeaders: ["Authorization"],
};

app.use(cors(corsOptions));

app.use(morgan("dev"));

app.use(express.json({ limit: "10mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "10mb"
}));


/**
 * @swagger
 * /:
 *   get:
 *     summary: Check that Authservice is running
 *     tags:
 *       - Service Status
 *     responses:
 *       200:
 *         description: Authservice is running
 */
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Auth service is running properly !!!"
    });
});


// Swagger Documentation
app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
);


// User authentication routes
app.use("/api/auth/v1", Authrouter);


// Mail routes
app.use("/api/auth/mail", Mailrouter);


// Vendor authentication routes
app.use("/api/auth/v1", Vendorroute);


// Health routes
app.use("/health", healthRouter);


// Database connection and server start
ConnectionDB()
    .then(() => {

        app.listen(PORT, () => {
            console.log(`Auth service is running on port ${PORT}`);
            console.log(`Swagger Docs: http://localhost:${PORT}/api-docs`);
        });

        startGrpcServer();

    })
    .catch((error) => {
        console.log("error starting the server", error);
        process.exit(1);
    });
