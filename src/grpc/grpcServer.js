import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import UserModel from "../models/UserModel.js";
import Envs from "../utils/Envs.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const authProto = grpc.loadPackageDefinition(
    protoLoader.loadSync(path.join(__dirname, "./auth.proto"), {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
    })
).auth;

const isAllowed = (call) => {
    const key = call?.metadata?.get("x-internal-key")?.[0];
    return Boolean(key && key === Envs.INTERNAL_GRPC_KEY);
};

const GetUserById = async (call, callback) => {
    if (!isAllowed(call)) {
        return callback({ code: grpc.status.UNAUTHENTICATED, message: "Not allowed" });
    }

    try {
        const { userId } = call.request;

        if (!mongoose.isValidObjectId(userId)) {
            return callback(null, { success: false, message: "User not found", data: null });
        }

        const user = await UserModel.findById(userId).lean();

        if (!user) {
            return callback(null, { success: false, message: "User not found", data: null });
        }

        return callback(null, {
            success: true,
            message: "User found",
            data: {
                id: String(user._id),
                username: user.name || "",
                email: user.email || "",
                phone: user.phone || "",
                role: user.role || "user",
                storeName: user.store_name || "",
            },
        });
    } catch (error) {
        return callback({ code: grpc.status.INTERNAL, message: error.message });
    }
};

const GetAdminMetrics = async (call, callback) => {
    if (!isAllowed(call)) {
        return callback({ code: grpc.status.UNAUTHENTICATED, message: "Not allowed" });
    }

    try {
        const { fromDate, toDate } = call.request;
        const dateFilter = {};

        if (fromDate || toDate) {
            const isDateOnly = (value) => {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
                const date = new Date(`${value}T00:00:00.000Z`);
                return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
            };
            if (!fromDate || !toDate || !isDateOnly(fromDate) || !isDateOnly(toDate) || fromDate > toDate) {
                return callback({ code: grpc.status.INVALID_ARGUMENT, message: "Provide a valid inclusive fromDate and toDate range." });
            }

            const start = new Date(`${fromDate}T00:00:00.000Z`);
            const endExclusive = new Date(`${toDate}T00:00:00.000Z`);
            endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
            dateFilter.createdAt = { $gte: start, $lt: endExclusive };
        }

        const [totalUsers, activeVendors, suspendedVendors] = await Promise.all([
            UserModel.countDocuments({ role: "user", ...dateFilter }),
            UserModel.countDocuments({
                role: "vendor",
                is_active: true,
                status: { $ne: "Suspended" },
                ...dateFilter,
            }),
            UserModel.countDocuments({ role: "vendor", status: "Suspended", ...dateFilter }),
        ]);

        return callback(null, {
            success: true,
            message: "Admin metrics fetched",
            totalUsers,
            activeVendors,
            suspendedVendors,
        });
    } catch (error) {
        return callback({ code: grpc.status.INTERNAL, message: error.message });
    }
};

const startGrpcServer = () => {
    const server = new grpc.Server();
    server.addService(authProto.AuthService.service, { GetUserById, GetAdminMetrics });

    server.bindAsync(`0.0.0.0:${Envs.GRPC_PORT}`, grpc.ServerCredentials.createInsecure(), (error) => {
        if (error) {
            console.error("Auth gRPC failed to start:", error.message);
            return;
        }
        console.log(`Auth gRPC server running on ${Envs.GRPC_PORT}`);
    });
};

export default startGrpcServer;
