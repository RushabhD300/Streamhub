import {asyncHandler} from '../utils/asyncHandler.js';
import {ApiError} from '../utils/ApiError.js';
import {User} from '../models/user.model.js'
const registerUser = asyncHandler( async(req,res) => {
    // await  res.status(201).json({
    //     message: "User created successfully!!"
    // })
   //1. get user details from the frontend
   //2. validation - not empty
   //3. check if user already exists - username, email
   //4. check for images, check for avatar
   //5. upload them on cloudinary, avatar
   //6. create user object - create entry in db
   //7. remove password and user token field from response
   //8. check for user creation
   //9. return response
    
    const {fullName, username, password, email} = await req.body //from form and body
    console.log("Email from the body is as follows: ", email, username, fullName, password);

    if(
        [fullName, username, password, email].some((field) => field?.trim() === "")
    ){
        throw new ApiError(400, "All Fields are required")
    }

    const existedUser = User.findOne({
        $or: [{username}, {email}]
    })

})

export {registerUser}