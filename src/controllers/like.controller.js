import mongoose, {isValidObjectId} from "mongoose"
import {Like} from "../models/like.model.js"
import {Video} from "../models/video.model.js"
import {Comment} from "../models/comment.model.js"
import {Tweet} from "../models/tweet.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const toggleVideoLike = asyncHandler(async (req, res) => {
    const {videoId} = req.params
    //TODO: toggle like on video
    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid videoId!!");
    }

    const video = await Video.findById(videoId);

    if(!video){
        throw new ApiError(404, "Video not found!!");
    }

    //check if the user has already liked this video
    const alreadyLiked = await Like.findOne({
        video: videoId,
        likedBy: req.user?._id,
    });

    //if already liked -> remove the like (unlike)
    if(alreadyLiked){
        await Like.findByIdAndDelete(alreadyLiked?._id);

        return res
            .status(200)
            .json(new ApiResponse(200, { isLiked: false }, "Video unliked successfully!!"));
    }

    //else -> add a new like
    const like = await Like.create({
        video: videoId,
        likedBy: req.user?._id,
    });

    if(!like){
        throw new ApiError(500, "Failed to like the video, please try again later!!");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, { isLiked: true }, "Video liked successfully!!"));
})

const toggleCommentLike = asyncHandler(async (req, res) => {
    const {commentId} = req.params
    //TODO: toggle like on comment
    if(!isValidObjectId(commentId)){
        throw new ApiError(400, "Invalid commentId!!");
    }

    const comment = await Comment.findById(commentId);

    if(!comment){
        throw new ApiError(404, "Comment not found!!");
    }

    //check if the user has already liked this comment
    const alreadyLiked = await Like.findOne({
        comment: commentId,
        likedBy: req.user?._id,
    });

    //if already liked -> remove the like (unlike)
    if(alreadyLiked){
        await Like.findByIdAndDelete(alreadyLiked?._id);

        return res
            .status(200)
            .json(new ApiResponse(200, { isLiked: false }, "Comment unliked successfully!!"));
    }

    //else -> add a new like
    const like = await Like.create({
        comment: commentId,
        likedBy: req.user?._id,
    });

    if(!like){
        throw new ApiError(500, "Failed to like the comment, please try again later!!");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, { isLiked: true }, "Comment liked successfully!!"));
})

const toggleTweetLike = asyncHandler(async (req, res) => {
    const {tweetId} = req.params
    //TODO: toggle like on tweet
    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "Invalid tweetId!!");
    }

    const tweet = await Tweet.findById(tweetId);

    if(!tweet){
        throw new ApiError(404, "Tweet not found!!");
    }

    //check if the user has already liked this tweet
    const alreadyLiked = await Like.findOne({
        tweet: tweetId,
        likedBy: req.user?._id,
    });

    //if already liked -> remove the like (unlike)
    if(alreadyLiked){
        await Like.findByIdAndDelete(alreadyLiked?._id);

        return res
            .status(200)
            .json(new ApiResponse(200, { isLiked: false }, "Tweet unliked successfully!!"));
    }

    //else -> add a new like
    const like = await Like.create({
        tweet: tweetId,
        likedBy: req.user?._id,
    });

    if(!like){
        throw new ApiError(500, "Failed to like the tweet, please try again later!!");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, { isLiked: true }, "Tweet liked successfully!!"));
}
)

const getLikedVideos = asyncHandler(async (req, res) => {
    //TODO: get all liked videos

    //1. match: likes made by the current user on videos
    //2. join the videos table: get the video details
    //3. inside the videos join -> join the users table for the owner details
    //4. unwind the likedVideo array (one video per like)
    //5. remove videos that are unpublished / deleted
    //6. sort by latest like first
    //7. project: only the fields needed on the frontend
    const likedVideos = await Like.aggregate([
        {
            $match: {
                likedBy: new mongoose.Types.ObjectId(req.user?._id),
                video: { $exists: true },
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "video",
                foreignField: "_id",
                as: "likedVideo",
                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "ownerDetails",
                            pipeline: [
                                {
                                    $project: {
                                        username: 1,
                                        fullName: 1,
                                        avatar: 1,
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            ownerDetails: {
                                $first: "$ownerDetails",
                            }
                        }
                    }
                ]
            }
        },
        {
            $unwind: "$likedVideo",
        },
        {
            $match: {
                "likedVideo.isPublished": true,
            }
        },
        {
            //Like model has no timestamps, but _id (ObjectId) contains the creation time
            $sort: {
                _id: -1,
            }
        },
        {
            $project: {
                _id: 0,
                likedVideo: {
                    _id: 1,
                    videoFile: 1,
                    thumbnail: 1,
                    title: 1,
                    description: 1,
                    duration: 1,
                    views: 1,
                    createdAt: 1,
                    ownerDetails: 1,
                }
            }
        }
    ]);

    return res
        .status(200)
        .json(new ApiResponse(200, likedVideos, "Liked videos fetched successfully!!"));
})

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}
