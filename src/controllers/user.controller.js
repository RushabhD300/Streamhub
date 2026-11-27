import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/user.model.js';
import { uploadFileOnCloudinary } from '../utils/cloudinary.js'
import { ApiResponse } from '../utils/ApiResponse.js';
import jwt from "jsonwebtoken";
import { deleteFromCloudinary } from '../utils/deleteFromCloudinary.js';
import mongoose from 'mongoose';

const generateAccessAndRefreshToken = async(userId) => {
    try{
        const user = await User.findById(
            userId
        )

        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return {accessToken, refreshToken}

    }catch(error){
        console.log("Token Error: ", error)
        throw new ApiError(500, "Something went wrong, while generating access and refresh tokens, Please try again!!")
    }
    
}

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
        [fullName, username, password, email].some((field) => !field?.trim())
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
    const avatarLocalPath = req.files?.avatar?.[0]?.path;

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
        avatar: {
            public_id: avatar.public_id,
            url: avatar.url
        },
        username: username.toLowerCase(),
        password,
        email,
        //cover image is optional -> only save it when it was uploaded
        coverImage: coverImage
            ? { public_id: coverImage.public_id, url: coverImage.url }
            : undefined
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

});

const loginUser = asyncHandler( async (req, res) => {
    ///kind of a get request.
    //1. request for username/ email  and password from frontend
    //2. check the username exists in the database --> if no--> Redirect user to register page.
    //3. check for the credentials in hte database associated wikth the email. (Find operation)
    //4. if credentails match then the user shall redirected to Homepage.
    //5. if credential didn't match --> throw 400 error code --> PAssweord and username don't match
    //6. in no. 4, generate access and refresh token for the user and store.
    //7. if the email exist we can check for the refresh token and access toekn are not expired in the backend --> 
    //8. if access token exist then, user shall be able to login without password.
    //9. if access token is expired then, check if hte refresh token is expired or not?
    //10. if refresh token is expired then, ask user to enter the password after the email matches in the db and generate access & refresh token.
    //11. if refresh token is not expired then, ask if the user has the refresh token --> if this matches in the database then allow user to login. 
    //Send the access and refresh token in cookie --> secure cookies.

    const {username, email, password} = await req.body;

    if(!(username || email)){
        throw new ApiError(400, "Username and email is required")
    }

    // if(
    //     [username, email].some( (field) => {field?.trim() = ""} )
    // ){
    //     return new ApiError(400, "Username or email is required!!")
    // }

    //if exist then,
    const currentUser = await User.findOne({
        $or: [{username}, {email}]
    })

    if(!currentUser){
        throw new ApiError(404, "Cannot find username or email!!");
    }

    const isPasswordValid = await currentUser.isPasswordCorrect(password);

    if( !isPasswordValid )
        throw new ApiError(401, "Invalid credentials entered, Please try Again!!");

    const {accessToken, refreshToken} = await generateAccessAndRefreshToken(currentUser._id);

    const loggedInUser = await User.findById(currentUser._id).select(
        "-password -refreshToken"
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200,
            {
                currentUser: loggedInUser, accessToken, refreshToken
            },
            "User logged in successfully!!"
            
        )
    )

})

//Logout functionality
const logoutUser = asyncHandler ( async(req,res) => {
    //1. delete the cookies
    //3. remove access token and refresh token
    //4. REdirect to login page!!

    //How to find which user is to be logout!! -> we also need to verify the jwt fromthe available token
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset:{
                refreshToken: 1 //this removes the field from document
            }
        },
        {
            new: true
        }
    )

    const options ={
        httpOnly: true,
        secure: true
    }
    console.log("User refresh token in DB:", req.user.refreshToken)
    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(
        new ApiResponse(
            200,
            {},
            "User Logged Out Successfully!!"
        )
    )
})

const generatenewRefreshToken = asyncHandler( async (req, res) =>{
   try {
     //Get the token from the cookies
     const token = await req.cookies?.refreshToken || req.header("Authorization")?.replace("Bearer ", "")
     //Checdk - if token doesn't exist!!
     if(!token){
         throw new ApiError(401, "Unauthorized request, please try again later!!");
     }
 
     //verifying the decoded token
     const decodedToken = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)
 
     const currentUser = await User.findById(decodedToken?._id);
 
     if(!currentUser){
         throw new ApiError(401, "Unauthorized access");
     }
 
     if(token != currentUser?.refreshToken){
         throw new ApiError(401, "Refresh token is expired or used!!");
     }
 
     const options ={
         httpOnly: true,
         secure: true
     }
 
     const {accessToken, refreshToken} = await generateAccessAndRefreshToken(currentUser?._id);
 
     return res
     .status(200)
     .cookie("accessToken", accessToken, options)
     .cookie("refreshToken", refreshToken, options)
     .json( new ApiResponse(
         200,
         {
             accessToken,
             refreshToken
         },
         "New Access Token is refreshed!!"
     )
     )
   } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh Token")
   }

} )

//Get users
const getUser = asyncHandler(async(req, res) =>{
    return res.
    status(200)
    .json(new ApiResponse(
        200,
        req.user,
        "User fetched successfully!!"
    )
    )
})

//Change Password:
const changePassword = asyncHandler( async(req,res) => {
    //fields from frontend: oldPassword, newPassword
    const {oldPassword, newPassword} = req.body;

    //check if the oldPasswrod is correct?
    //before: the user would only be able to check change the password when he is loggedIn?
    const user = await User.findById(req.user?._id);
    const userPassCorrect = await user.isPasswordCorrect(oldPassword);

    if(!userPassCorrect){
        throw new ApiError(400, "Invalid Old Password!!");
    }

    user.password = newPassword
    await user.save({validateBeforeSave: false})

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "User password changed Successfully!!"
        )
    )
} )

const updateAccountDetails = asyncHandler(  async(req, res) => {
    //Take data from the from the frontend
    //fields: username: FullName, email
    const {username, fullName, email} = req.body;

    if(!(fullName || email)){
        throw new ApiError(400, "All fields are required!!")
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                fullName: fullName,
                email: email
            }
        },
        {new: true}
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            user,
            "Account Details updated Successfully!!"
        )
    )
})

const updateUserAvatar = asyncHandler(  async(req,res) => {
    const avatarLocalPath = req.file?.path;

    if(!avatarLocalPath){
        throw new ApiError(400, "Avatar file is missing")
    }

    const avatar = await uploadFileOnCloudinary(avatarLocalPath)

    if (!avatar?.url) {
        throw new ApiError(400, "Error while uploading the avatar");
    }

    const oldUser = await User.findById(req.user?._id);
    const oldAvatarPublicId = oldUser?.avatar?.public_id;

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                avatar: {
                    public_id: avatar.public_id,
                    url: avatar.url
                }
            }
        },
        {
            new: true
        }
    ).select("-password")

    //Delete old image
    if(oldAvatarPublicId){
        await deleteFromCloudinary(oldAvatarPublicId)
    }

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            user,
            "Avatar Updated Successfully"
        )
    )
})

const updateCoverImage = asyncHandler( async(req,res) => {
    const coverImageLocalPath = req.file?.path

    if (!coverImageLocalPath) {
        throw new ApiError(400, "Cover Image is missing!!")
    }

    const currentUser = await User.findById(req.user?._id);

    const coverImage = await uploadFileOnCloudinary(coverImageLocalPath);

    if (!coverImage?.url) {
        throw new ApiError(400, "Error while uploading cover image!!")
    }

    const oldCoverImgPublicId = currentUser?.coverImage?.public_id;

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                coverImage: {
                    public_id: coverImage.public_id,
                    url: coverImage.url
                }
            }
        },
        {
            new: true
        }
    ).select("-password")

    if(oldCoverImgPublicId) await deleteFromCloudinary(oldCoverImgPublicId);

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            user,
            "Cover image updated successfully!!"
        )
    )
})

const getUserChannelProfile = asyncHandler( async (req,res) => {
    //Get username
    const {username} = req.params;

    if(!username?.trim()){
        throw new ApiError(400, "Username is missing!!");
    }

    const channel = await User.aggregate([
        {
            $match: {//to match or find the channel
                username: username?.toLowerCase()
            }
        },{
            $lookup: {//Search 
                from: "subscriptions", //model name
                localField: "_id",//for current user
                foreignField: "channel",//what from selected model
                as: "subscribers"//Name of the actual search??
            }
        },{
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "SubscribedTo"
            }
        },
        {
            $addFields: {
                subscribersCount: {
                    $size: "$subscribers"
                },
                channelSubscribedToCount: {
                    $size: "$SubscribedTo"
                },
                isSubscribed: {
                    $cond:{
                        if: {$in: [req.user?._id, "$subscribers.subscriber"]}, //in operator checks in arrays and objects too!!
                        then: true,
                        else: false
                    }
                }
            }
        },{
            $project: {
                fullName: 1,
                username: 1,
                subscribersCount: 1,
                channelSubscribedToCount: 1,
                isSubscribed: 1,
                avatar: 1,
                coverImage: 1
            }
        }
    ])

    if(!channel?.length){
        throw new ApiError(404, "Channel does not exist!!")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(200, channel[0], "User Channel fetched Successfully!!")
    )
})

const getWatchHistory = asyncHandler(async (req,res) => {

    const users = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                {
                                    $project: {
                                        fullName: 1,
                                        avatar: 1,
                                        username: 1
                                    }
                                }
                            ]
                        }
                    },{//to get hte first field of the array element of the owner!!
                        $addFields:{
                            owner:{//overriding do it at your own risk
                                $first: "$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            users[0].watchHistory,
            "Watch History fetched successfully!!"
        )
    )
})

export {
    registerUser,
    loginUser,
    logoutUser,
    generatenewRefreshToken,
    getUser,
    changePassword,
    updateAccountDetails,
    updateUserAvatar,
    updateCoverImage,
    getUserChannelProfile,
    getWatchHistory
}