import { v2 as cloudinary} from "cloudinary";
import fs from "fs";

// Configuration
    cloudinary.config({ 
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
        api_key: process.env.CLOUDINARY_API_KEY, 
        api_secret: process.env.CLOUDINARY_API_SECRET 
    });
    
    // File Upload 
    const uploadFileOnCloudinary = async (pathFileLocal) => {
        try {
            if(!pathFileLocal) return null
            const response = await cloudinary.uploader.upload(pathFileLocal, {
                resource_type: 'auto',
                quality: 'auto'
            })
            // console.log("File is uploaded successfully on Cloudinary")
            // console.log("output for the variable response: ", response.url);
            fs.unlinkSync(pathFileLocal);
            return response;
            
        } catch (error) {
            fs.unlinkSync(pathFileLocal)
            return null;
        }
    }
    
export {uploadFileOnCloudinary}