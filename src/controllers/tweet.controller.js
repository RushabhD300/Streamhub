import mongoose, { isValidObjectId } from "mongoose"
import {Tweet} from "../models/tweet.model.js"
import {User} from "../models/user.model.js"
import {Like} from "../models/like.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createTweet = asyncHandler(async (req, res) => {
    //TODO: create tweet
    const {content} = req.body;

    if(!content){
        throw new ApiError(400, "content is required!!");
    }

    const tweet = await Tweet.create({
        content,
        owner: req.user?._id,
    });

    if(!tweet){
        throw new ApiError(500, "failed to create a new tweet!!, please try again later!!");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, tweet, "Tweet created successfully!!!"));
})

const getUserTweets = asyncHandler(async (req, res) => {
    // TODO: get user tweets
    const { userId } = req.params;

    if(!isValidObjectId(userId)){
        throw new ApiError(400, "Invalid userId!!");
    }

    //to display the tweets on frontend: user avatar, likes and tweet content
    //match teh userID
    //1. user details, - joins
    //2. project: username and avatar of the user
    //3. join s the likes table: project the likedBy
    //4. addfields: like counts, ownerdetails, isLiked
    //5. sort by descending
    //6. project: contnet, ownerdetails, likescount, createdAt, isLiked 
    const tweets = await Tweet.aggregate([
        {
            $match: {
                owner: new mongoose.Types.ObjectId(userId),
            }
        },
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
                            "avatar.url": 1
                        }
                    }
                ]
            }
        },
        {
            $lookup: {
                from: "likes",
                localField: "_id",
                foreignField: "tweet",
                as: "likeDetails",
                pipeline: [
                    {
                        $project: {
                            likedBy: 1,
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                likesCount: {
                    $size: "$likeDetails"
                },
                ownerDetails: {
                    $first: "$ownerDetails",
                },
                isLiked: {
                    $cond: {
                        if: {$in: [
                            req.user?._id,
                            "$likeDetails.likedBy"
                        ]},
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $sort: {
                createdAt: -1,
            }
        },
        {
            $project: {
                content: 1,
                ownerDetails: 1,
                likesCount: 1,
                createdAt: 1,
                isLiked: 1
            }
        }
    ]);

    return res
    .status(200)
    .json(new ApiResponse(200, tweets, "Tweets Fetched Successfully!!"));

});

const updateTweet = asyncHandler(async (req, res) => {
    //TODO: update tweet
    const { content } = req.body;
    const { tweetId } = req.params;

    if(!content){
        throw new ApiError(400, "content is required!!");
    }

    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "Invalid tweetId!!");
    }

    const tweet = await Tweet.findById(tweetId);

    if(!tweet){
        throw new ApiError(404, "Tweet not found!!");
    }

    //only the owner of the tweet can edit it
    if(tweet?.owner.toString() !== req.user?._id.toString()){
        throw new ApiError(400, "You can't edit this tweet as you are not the owner!!");
    }

    const updatedTweet = await Tweet.findByIdAndUpdate(
        tweetId,
        {
            $set: {
                content,
            }
        },
        { new: true }
    );

    if(!updatedTweet){
        throw new ApiError(500, "Failed to update the tweet, please try again later!!");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, updatedTweet, "Tweet updated successfully!!"));
})

const deleteTweet = asyncHandler(async (req, res) => {
    //TODO: delete tweet
    const { tweetId } = req.params;

    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "Invalid tweetId!!");
    }

    const tweet = await Tweet.findById(tweetId);

    if(!tweet){
        throw new ApiError(404, "Tweet not found!!");
    }

    //only the owner of the tweet can delete it
    if(tweet?.owner.toString() !== req.user?._id.toString()){
        throw new ApiError(400, "You can't delete this tweet as you are not the owner!!");
    }

    const tweetDeleted = await Tweet.findByIdAndDelete(tweet?._id);

    if(!tweetDeleted){
        throw new ApiError(500, "Failed to delete the tweet, please try again later!!");
    }

    //remove the likes attached to this tweet
    await Like.deleteMany({
        tweet: tweetId
    });

    return res
        .status(200)
        .json(new ApiResponse(200, { tweetId }, "Tweet deleted successfully!!"));
})

export {
    createTweet,
    getUserTweets,
    updateTweet,
    deleteTweet
}