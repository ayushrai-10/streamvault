import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

const configureCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
};

const safeUnlink = (filePath) => {
    if (filePath && fs.existsSync(filePath)) {
        try {
            fs.unlinkSync(filePath);
        } catch {
            // ignore cleanup errors
        }
    }
};

const uploadOnCloudinary = async (localFilePath) => {
    try {
        if (!localFilePath) return null;
        configureCloudinary();

        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto",
        });

        safeUnlink(localFilePath);
        return response;
    } catch (error) {
        safeUnlink(localFilePath);
        return null;
    }
};

const deleteFromCloudinary = async (fileUrl, resourceType = "image") => {
    try {
        if (!fileUrl) return null;
        configureCloudinary();

        const urlParts = fileUrl.split("/");
        const fileWithExt = urlParts[urlParts.length - 1];
        const publicId = fileWithExt.split(".")[0];
        if (!publicId) return null;

        return await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
        });
    } catch (error) {
        return null;
    }
};

export { uploadOnCloudinary, deleteFromCloudinary };
