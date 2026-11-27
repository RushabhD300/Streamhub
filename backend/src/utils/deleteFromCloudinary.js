import {v2 as cloudinary} from "cloudinary";

//public_id: the id cloudinary returned on upload (stored in the model as { public_id, url })
//resource_type: "image" (default) or "video" -> cloudinary needs this to find video files
const deleteFromCloudinary = async (public_id, resource_type = "image") => {
    try{
        if(!public_id) return null;

        //Delete the file from cloudinary
        const result = await cloudinary.uploader.destroy(public_id, {
            resource_type
        });

        if (result.result === 'ok') {
            console.log("Old file deleted successfully");
            return result;
        } else {
            console.log("Failed to delete old file:", result);
            return null;
        }

    }catch(error){
        console.log("Error while deleting old file", error)
        return null
    }

}

export {deleteFromCloudinary}
