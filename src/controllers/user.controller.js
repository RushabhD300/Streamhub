import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/user.model.js';
import { uploadFileOnCloudinary } from '../utils/cloudinary.js'
import { ApiResponse } from '../utils/ApiResponse.js';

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

    const existedUser = await User.findOne({
        $or: [{username}, {email}]
    })

    if(existedUser){
        throw new ApiError(409, "User with email or password already exists!!")
    }

    //File Handling:
    console.log(req.files)
    const avatarLocalPath = req.files?.avatar[0]?.path;

    //For cover image:
    //const coverImageLocalPath = req.files?.coverImage[0].path;

    let coverImageLocalPath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0){
        coverImageLocalPath = req.files.coverImage[0].path;
    }
    //Check for avatarLocalPath:
    if(!avatarLocalPath){
        throw new ApiError(400, "Avatar File is required!!");
    }

    const avatar = await uploadFileOnCloudinary(avatarLocalPath);
    const coverImage = await uploadFileOnCloudinary(coverImageLocalPath);

    if(!avatar){
        throw new ApiError(400, "Avatar File is required!!");
    }

    //User creation in Database:
    const user = await User.create({
        fullName,
        avatar: avatar.url,
        username: username.toLowerCase(),
        password,
        email,
        coverImage: coverImage?.url || ""
    });

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    if(!createdUser){
        throw new ApiError(500, "Something went wrong while registering user!!");
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User Registration Successful")
    )

})

export {registerUser}