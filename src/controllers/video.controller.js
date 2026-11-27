import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.model.js"
import {User} from "../models/user.model.js"
import { Like } from "../models/like.model.js"
import {Comment} from "../models/comment.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import {uploadFileOnCloudinary} from "../utils/cloudinary.js"
import { deleteFromCloudinary } from "../utils/deleteFromCloudinary.js"


const getAllVideos = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query
    //TODO: get all videos based on query, sort, pagination
    
    // for using Full Text based search u need to create a search index in mongoDB atlas
    // you can include field mapppings in search index eg.title, description, as well
    // Field mappings specify which fields within your documents should be indexed for text search.
    // this helps in seraching only in title, desc providing faster search results
    // here the name of search index is 'search-videos'



    const pipeline = [];
    //Query the search
    if(query){
        pipeline.push({
            $search: {
                index: "search-videos",
                text: {
                    query: query,
                    path: ["title", "description"]
                }
            }
        });
    }

    //userID
    if(userId){
        if(!isValidObjectId(userId)){
            throw new ApiError(400, "Invalid User")
        }

        pipeline.push({
            $match: {
                owner: new mongoose.Types.ObjectId(userId)
            }
        });
    }

    //fetch videos that are set to isPublished
    pipeline.push({
        $match: {isPublished : true}
    })

    //Sort and sort Type
    if(sortBy && sortType){
        pipeline.push({
            $sort: {
                [sortBy]: sortType === "asc" ? 1 : -1
            }
        });
    }else{
        pipeline.push({
            $sort: {createdAt: -1}
        });
    }

    pipeline.push({
        $lookup:{
            from: "users",
            localField: "owner",
            foreignField: "_id",
            as: "ownerDetails",
            pipeline: [
                {
                    $project: {
                        username: 1,
                        avatar: 1
                    }
                }
        ]
        }
    },{
        $unwind: "$ownerDetails"
    });

    const videoAggregate = Video.aggregate(pipeline);

    const options ={
        page: parseInt(page, 10),
        limit: parseInt(limit, 10)
    }

    const video = await Video.aggregatePaginate(videoAggregate, options);

    return res
    .status(200)
    .json(
        new ApiResponse(200, video, "Videos Fetched Successfully!!")
    )

})

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description} = req.body
    // TODO: get video, upload to cloudinary, create video

    //check if the title and the description exist or not
    //not - throw an error 400: all fields are required
    if([title, description].some((fields) => !fields?.trim())){
        throw new ApiError(400, "All fields are required!!")
    }
    //cloudinary video or thumbnail paths
    const videoFilePath = req.files?.videoFile?.[0]?.path
    const thumbnailFilePath = req.files?.thumbnail?.[0]?.path
    //if the path exist or not
    if(!videoFilePath){
        throw new ApiError(400, "video File path is required")
    }

    if(!thumbnailFilePath){
        throw new ApiError(400, "Thumbnail File path is required")
    }
    //upload both to cloudinary
    const videoFile = await uploadFileOnCloudinary(videoFilePath)
    const thumbnail = await uploadFileOnCloudinary(thumbnailFilePath)
    //check if they exist or the upload is fail

    if(!videoFile){
        throw new ApiError(404, "VideoFile not found!!")
    }

    if(!thumbnail){
        throw new ApiError(404, "Thumbnail not found!!")
    }

    //create/ upload the video
    const video = await Video.create({
        title,
        description,
        duration: videoFile.duration,
        videoFile: {
            url: videoFile?.url,
            public_id: videoFile?.public_id
        },
        thumbnail: {
            url: thumbnail?.url,
            public_id: thumbnail?.public_id
        },
        owner: req.user?._id, 
        isPublished: false
    });

    const videoUploaded = await Video.findById(video?._id);
    //check if th evideo has uploaded or not!!
    if(!videoUploaded){
        throw new ApiError(500, "Video not uploaded successfully!!")
    }
    //retrun the response
    return res
    .status(201)
    .json(new ApiResponse(201, video, "Video uploaded successfully!!"))

})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: get video by id

    //1. check whether the videoID is valid or not
    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid videoId")
    }
    //2. check whether the user is valid or not
    if(!isValidObjectId(req.user?._id)){
        throw new ApiError(400, "Invalid User Id!!")
    }
    //3. get the video - aggregation 
    //a. match the video, 
    //b. get the likes using the lookup - joins
    //c. get the subscriber details - get the users first then in the sub-pipeline, then go for the joins of the subscribers using the id
    // c. 1 : we need to update the fields, subscribers count, check if the subscriber is subscribeed or not??
    //c. 2 : project: username, avatar, subscriber count, is subscribeed
    //d. likes count,m owner, isliked ? 
    //e. project, videourl, title, descriptiokn, view, createdAt, duration, comments, owner, likescount, isLiked 
    const video = await Video.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $lookup: {
                from: "likes",
                localField: "_id",
                foreignField: "video",
                as: "likes"
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [
                    {
                        $lookup: {
                            from: "subscriptions",
                            localField: "_id",
                            foreignField: "channel",
                            as: "subscribers",
                        }
                    },
                    {
                        $addFields: {
                            subscribersCount: {
                                $size: "$subscribers"
                            },
                            isSubscribed: {
                                $cond: {
                                    if: {
                                        $in: [
                                            req.user?._id,
                                            "$subscribers.subscriber"
                                        ]
                                    },
                                    then: true,
                                    else: false
                                }
                            }
                        }
                    },
                    {
                        $project: {
                            username: 1,
                            avatar: 1,
                            subscribersCount: 1,
                            isSubscribed: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                likesCount: {
                    $size: "$likes"
                },
                owner: {
                    $first: "$owner"
                },
                isLiked: {
                    $cond: {
                        if: {
                            $in: [
                                req.user?._id,
                                "$likes.likedBy"
                            ]
                        },
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project: {
                "videoFile.url": 1,
                title: 1,
                description: 1,
                views: 1,
                createdAt: 1,
                duration: 1,
                owner: 1,
                likesCount: 1,
                isLiked: 1
            }
        }
    ])
    //4. aggregate always returns an array -> empty array means no video found: 404
    if(!video?.length){
        throw new ApiError(404, "Video not found!!")
    }
    //5. if fetched successfully, increment the views of the video and add the video to teh user watch history
    await Video.findByIdAndUpdate(videoId, {
        $inc: {
            views: 1
        }
    });

    await User.findByIdAndUpdate(req.user?._id, {
        $addToSet: {
            watchHistory: videoId
        }
    });

    //return the response: 
    return res
    .status(200)
    .json(
        new ApiResponse(200, video[0], "Video Details fetched successfully!!")
    )
});

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: update video details like title, description, thumbnail
    const {title, description} = req.body
     if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId");
    }

    if (!(title && description)) {
        throw new ApiError(400, "title and description are required");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "No video found");
    }

    if (video?.owner.toString() !== req.user?._id.toString()) {
        throw new ApiError(
            400,
            "You can't edit this video as you are not the owner"
        );
    }

    const thumbnailToDelete = video.thumbnail.public_id;

    const thumbnailLocalPath = req.file?.path;

    if (!thumbnailLocalPath) {
        throw new ApiError(400, "thumbnail is required");
    }

    const thumbnail = await uploadFileOnCloudinary(thumbnailLocalPath);

    if (!thumbnail) {
        throw new ApiError(400, "thumbnail not found");
    }

    const updatedVideo = await Video.findByIdAndUpdate(
        videoId,
        {
            $set: {
                title,
                description,
                thumbnail: {
                    public_id: thumbnail?.public_id,
                    url: thumbnail?.url
                }
            }
        },
        { new: true }
    );

    if (!updatedVideo) {
        throw new ApiError(500, "Failed to update video please try again");
    }

    if (updatedVideo) {
        await deleteFromCloudinary(thumbnailToDelete);
    }

    return res
        .status(200)
        .json(new ApiResponse(200, updatedVideo, "Video updated successfully"));

})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: delete video
    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid video Id!!")
    }

    const video = await Video.findById(videoId);

    if(!video){
        throw new ApiError(404, "No video found!!")
    }

    //check the owner of the video;
    if (video?.owner.toString() !== req.user?._id.toString()) {
        throw new ApiError(
            400,
            "You can't delete this video as you are not the owner"
        );
    }

    const videoDeleted = await Video.findByIdAndDelete(video?._id);

    if(!videoDeleted){
        throw new ApiError(400, " Failed to delete the video, please try again later!!!")
    }

    await deleteFromCloudinary(video.thumbnail.public_id);
    await deleteFromCloudinary(video.videoFile.public_id, "video");

    await Like.deleteMany({
        video: videoId
    });

    //remove the likes on this video's comments, before deleting the comments
    const commentIds = await Comment.find({ video: videoId }).distinct("_id");

    await Like.deleteMany({
        comment: { $in: commentIds }
    });

    await Comment.deleteMany({
        video: videoId
    })

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Video Deleted successfully!!"));
});

const togglePublishStatus = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId");
    }

    const video = await Video.findById(videoId);

    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    if (video?.owner.toString() !== req.user?._id.toString()) {
        throw new ApiError(
            400,
            "You can't toogle publish status as you are not the owner"
        );
    }

    const toggledVideoPublish = await Video.findByIdAndUpdate(
        videoId,
        {
            $set: {
                isPublished: !video?.isPublished
            }
        },
        { new: true }
    );

    if (!toggledVideoPublish) {
        throw new ApiError(500, "Failed to toogle video publish status");
    }

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { isPublished: toggledVideoPublish.isPublished },
                "Video publish toggled successfully"
            )
        );

})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}