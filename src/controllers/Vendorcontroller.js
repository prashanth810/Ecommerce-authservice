import validator from "validator";
import bcrypt from "bcrypt";
import UserModel from "../models/UserModel.js";
import CreateToken from "../helperfunctions/CreateToken.js";

const toApprovalRow = (vendor) => ({
    id: String(vendor._id),
    shop: vendor.store_name,
    email: vendor.email,
    category: vendor.Bussiness_category,
    registeredOn: vendor.createdAt,
    documents: "Not Required",
    status: vendor.status === "Pending Review"
        ? "Pending Review"
        : vendor.status === "Rejected"
            ? "Rejected"
            : vendor.is_active ? "Approved" : "Pending Review",
});

// vendor register
const Vendoreregister = async (req, res) => {
    const { name, store_name, Bussiness_category, email, password, role } = req.body;
    try {
        if (!name) {
            return res.status(400).json({ success: false, message: "Name is required !!!" });
        }

        if (!role) {
            return res.status(400).json({ success: false, message: "Role is required !!!" })
        }

        if (!["vendor"].includes(role)) {
            return res.status(400).json({ success: false, message: "Invalid role !!!" })
        }

        if (!store_name) {
            return res.status(400).json({ success: false, message: "Store name is required !!!" });
        }

        if (!Bussiness_category) {
            return res.status(400).json({ success: false, message: "Bussiness category is required !!!" });
        }

        if (typeof email !== "string" || email.trim() === "") {
            return res.status(400).json({ success: false, message: "Email is required !!!" });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ success: false, message: "Invalid email format !!!" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const vendor = await UserModel.findOne({ email: normalizedEmail });

        if (vendor) {
            return res.status(409).json({ success: false, message: "A vendor account already exists for this email." });
        }

        if (typeof password !== "string" || password.trim() === "") {
            return res.status(400).json({ success: false, message: "Password is required !!!" });
        }

        if (!validator.isStrongPassword(password)) {
            return res.status(400).json({ success: false, message: "Password is not strong enough !!!" })
        }

        const salt = await bcrypt.genSalt(10);
        const hashedpassword = await bcrypt.hash(password, salt);

        const vendoracc = await UserModel.create({
            name,
            store_name,
            Bussiness_category,
            email: normalizedEmail,
            role,
            is_active: false,
            status: "Pending Review",
            password: hashedpassword
        })

        const newvendor = vendoracc.toObject();
        delete newvendor.password;

        return res.status(201).json({
            success: true,
            message: "Your application was submitted and is waiting for admin approval.",
            data: newvendor,
        })
    }
    catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "A vendor account already exists for this email." });
        }
        console.error("Vendor registration error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
}

// vendor login
const vendorlogin = async (req, res) => {
    const { email, password, role } = req.body;
    try {
        if (typeof email !== "string" || email.trim() === "") {
            return res.status(400).json({ success: false, message: "Email is required !!!" });
        }

        if (!validator.isEmail(email)) {
            return res.status(400).json({ success: false, message: "Invalid email formate !!!" });
        }

        if (typeof password !== "string" || password.trim() === "") {
            return res.status(400).json({ success: false, message: "Password is required !!!" });
        }

        if (role !== "vendor") {
            return res.status(400).json({ success: false, message: "Invalid role !!!" });
        }

        const vendor = await UserModel.findOne({
            email: email.trim().toLowerCase(),
            role: "vendor",
        });

        if (!vendor) {
            return res.status(404).json({ success: false, message: "Invalid credentials." });
        }

        const passwordMatches = await bcrypt.compare(password, vendor.password);

        if (!passwordMatches) {
            return res.status(400).json({ success: false, message: "Invalid credentials." });
        }

        if (vendor.status === "Pending Review") {
            return res.status(403).json({
                success: false,
                code: "VENDOR_PENDING_APPROVAL",
                message: "Your vendor application is waiting for admin approval.",
            });
        }

        if (vendor.status === "Rejected") {
            return res.status(403).json({
                success: false,
                code: "VENDOR_REJECTED",
                message: "Your vendor application was not approved. Please contact support.",
            });
        }

        if (!vendor.is_active || vendor.status !== "Active") {
            return res.status(403).json({
                success: false,
                code: "VENDOR_INACTIVE",
                message: "Your vendor account is inactive. Please contact support.",
            });
        }

        const token = CreateToken(vendor);

        const newvendor = vendor.toObject();
        delete newvendor.password;

        return res.status(200).json({
            success: true, message: "Vendor login successfullly !!!",
            data: newvendor,
            token,
        })
    }
    catch (error) {
        console.error("Vendor login error:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

const getVendorApprovals = async (req, res) => {
    try {
        if (req.user?.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied! Only admin can review vendor applications.",
            });
        }

        const vendors = await UserModel.find({ role: "vendor" }).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            data: vendors.map(toApprovalRow),
        });
    }
    catch (error) {
        console.error("Get vendor approvals error:", error);
        return res.status(500).json({ success: false, message: "Unable to load vendor applications." });
    }
};

const decideVendorApproval = async (req, res) => {
    try {
        if (req.user?.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied! Only admin can review vendor applications.",
            });
        }

        const { id } = req.params;
        const { status } = req.body;
        if (!/^[a-f\d]{24}$/i.test(id)) {
            return res.status(400).json({ success: false, message: "Invalid vendor id." });
        }
        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Approved or Rejected.",
            });
        }

        const vendor = await UserModel.findOneAndUpdate(
            { _id: id, role: "vendor", status: "Pending Review" },
            {
                status: status === "Approved" ? "Active" : "Rejected",
                is_active: status === "Approved",
            },
            { new: true, runValidators: true }
        );
        if (!vendor) {
            const exists = await UserModel.exists({ _id: id, role: "vendor" });
            if (exists) {
                return res.status(409).json({
                    success: false,
                    message: "This vendor application has already been reviewed.",
                });
            }
            return res.status(404).json({ success: false, message: "Vendor application not found." });
        }

        return res.status(200).json({
            success: true,
            message: `Vendor application ${status.toLowerCase()}.`,
            data: toApprovalRow(vendor),
        });
    }
    catch (error) {
        console.error("Decide vendor approval error:", error);
        return res.status(500).json({ success: false, message: "Unable to update this vendor application." });
    }
};

// all vendors
const getallvendors = async (req, res) => {
    try {
        const role = req.user?.role;

        // Only admin can access
        if (role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied! Only admin can view vendors."
            });
        }

        const requestedStatus = req.query.status ?? "All";
        if (typeof requestedStatus !== "string") {
            return res.status(400).json({
                success: false,
                message: "status must be one of All, Active, Inactive, Pending Review, Rejected, or Suspended."
            });
        }

        const status = requestedStatus.trim().toLowerCase();
        const statusFilters = {
            all: {},
            active: { is_active: true, status: { $ne: "Suspended" } },
            inactive: { is_active: false, status: { $nin: ["Suspended", "Pending Review", "Rejected"] } },
            "pending review": { status: "Pending Review" },
            rejected: { status: "Rejected" },
            suspended: { status: "Suspended" },
        };
        if (!Object.prototype.hasOwnProperty.call(statusFilters, status)) {
            return res.status(400).json({
                success: false,
                message: "status must be one of All, Active, Inactive, Pending Review, Rejected, or Suspended."
            });
        }

        const vendorFilter = {
            role: "vendor",
            ...statusFilters[status],
        };

        // Pagination
        const requestedPage = Number.parseInt(req.query.page, 10);
        const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
        const limit = 10;
        const skip = (page - 1) * limit;

        const totalVendors = await UserModel.countDocuments({ role: "vendor" });
        const totalMatchingVendors = await UserModel.countDocuments(vendorFilter);

        if (totalVendors === 0) {
            return res.status(404).json({
                success: false,
                message: "No vendors found!"
            });
        }

        // Get vendors with pagination
        const vendors = await UserModel.find(vendorFilter)
            .select("-password")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);
        const totalPages = Math.ceil(totalMatchingVendors / limit);

        return res.status(200).json({
            success: true,
            message: "Vendors fetched successfully",
            pagination: {
                totalVendors: totalMatchingVendors,
                currentPage: page,
                totalPages,
                limit,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            },
            data: vendors.map((vendor) => {
                const data = vendor.toObject();
                if (vendor.status !== "Pending Review" && vendor.status !== "Rejected") {
                    data.status = vendor.status === "Suspended"
                        ? "Suspended"
                        : vendor.is_active ? "Active" : "Inactive";
                }
                return data;
            })
        });

    } catch (error) {
        console.error("Get all vendors error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

export { Vendoreregister, vendorlogin, getVendorApprovals, decideVendorApproval, getallvendors };