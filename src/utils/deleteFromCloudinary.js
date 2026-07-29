import {v2 as cloudinary} from "cloudinary";
import { asyncHandler } from "./asyncHandler.js";

const deleteFromCloudinary = async (OldImage) => {
    try{
        if(!OldImage) return null;

        //Extract public ID from the Url:
        const imgUrlParts = OldImage.split('/');
        const uploadIndex = imgUrlParts.indexOf('upload')

        if(uploadIndex === -1){
            console.log("Invalid Cloudinary Url!!");
            return null;
        }
        //Get the public_id from the filename
        const uploadIndexWithExtension = imgUrlParts.slice(uploadIndex + 2).join('/');
        const public_id = uploadIndexWithExtension.substring(0, uploadIndexWithExtension.lastIndexOf('.'));

        //Delete the image from cloudinary
        const result = await cloudinary.uploader.destroy(public_id);

        if (result.result === 'ok') {
            console.log("Old image deleted successfully");
            return result;
        } else {
            console.log("Failed to delete old image:", result);
            return null;
        }

    }catch(error){
        console.log("Error while deleting old image", error)
        return null
    }

}

export {deleteFromCloudinary}