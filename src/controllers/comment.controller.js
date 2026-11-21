import mongoose, {isValidObjectId} from "mongoose"
import {Comment} from "../models/comment.model.js"
import {Video} from "../models/video.model.js"
import {Like} from "../models/like.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const getVideoComments = asyncHandler(async (req, res) => {
    //TODO: get all comments for a video
    const {videoId} = req.params
    const {page = 1, limit = 10} = req.query

    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid videoId!!");
    }

    const video = await Video.findById(videoId);

    if(!video){
        throw new ApiError(404, "Video not found!!");
    }

    //to display the comments on frontend: owner details, likes and comment content
    //1. match the videoId
    //2. join the users table: project username, fullName and avatar of the owner
    //3. join the likes table: project the likedBy
    //4. addfields: likes count, ownerDetails, isLiked
    //5. sort by latest comment first
    //6. project: content, createdAt, ownerDetails, likesCount, isLiked
    const commentsAggregate = Comment.aggregate([
        {
            $match: {
                video: new mongoose.Types.ObjectId(videoId),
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
                            fullName: 1,
                            avatar: 1,
                        }
                    }
                ]
            }
        },
        {
            $lookup: {
                from: "likes",
                localField: "_id",
                foreignField: "comment",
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
                createdAt: 1,
                updatedAt: 1,
                ownerDetails: 1,
                likesCount: 1,
                isLiked: 1,
            }
        }
    ]);

    const options = {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10)
    }

    const comments = await Comment.aggregatePaginate(commentsAggregate, options);

    return res
        .status(200)
        .json(new ApiResponse(200, comments, "Comments fetched successfully!!"));
})

const addComment = asyncHandler(async (req, res) => {
    // TODO: add a comment to a video
    const { videoId } = req.params;
    const { content } = req.body;

    if(!content){
        throw new ApiError(400, "content is required!!");
    }

    if(!isValidObjectId(videoId)){
        throw new ApiError(400, "Invalid videoId!!");
    }

    const video = await Video.findById(videoId);

    if(!video){
        throw new ApiError(404, "Video not found!!");
    }

    const comment = await Comment.create({
        content,
        video: videoId,
        owner: req.user?._id,
    });

    if(!comment){
        throw new ApiError(500, "Failed to add the comment, please try again later!!");
    }

    return res
        .status(201)
        .json(new ApiResponse(201, comment, "Comment added successfully!!"));
})

const updateComment = asyncHandler(async (req, res) => {
    // TODO: update a comment
    const { commentId } = req.params;
    const { content } = req.body;

    if(!content){
        throw new ApiError(400, "content is required!!");
    }

    if(!isValidObjectId(commentId)){
        throw new ApiError(400, "Invalid commentId!!");
    }

    const comment = await Comment.findById(commentId);

    if(!comment){
        throw new ApiError(404, "Comment not found!!");
    }

    //only the owner of the comment can edit it
    if(comment?.owner.toString() !== req.user?._id.toString()){
        throw new ApiError(400, "You can't edit this comment as you are not the owner!!");
    }

    const updatedComment = await Comment.findByIdAndUpdate(
        commentId,
        {
            $set: {
                content,
            }
        },
        { new: true }
    );

    if(!updatedComment){
        throw new ApiError(500, "Failed to update the comment, please try again later!!");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, updatedComment, "Comment updated successfully!!"));
})

const deleteComment = asyncHandler(async (req, res) => {
    // TODO: delete a comment
    const { commentId } = req.params;

    if(!isValidObjectId(commentId)){
        throw new ApiError(400, "Invalid commentId!!");
    }

    const comment = await Comment.findById(commentId);

    if(!comment){
        throw new ApiError(404, "Comment not found!!");
    }

    //only the owner of the comment can delete it
    if(comment?.owner.toString() !== req.user?._id.toString()){
        throw new ApiError(400, "You can't delete this comment as you are not the owner!!");
    }

    const commentDeleted = await Comment.findByIdAndDelete(comment?._id);

    if(!commentDeleted){
        throw new ApiError(500, "Failed to delete the comment, please try again later!!");
    }

    //remove the likes attached to this comment
    await Like.deleteMany({
        comment: commentId
    });

    return res
        .status(200)
        .json(new ApiResponse(200, { commentId }, "Comment deleted successfully!!"));
})

export {
    getVideoComments,
    addComment,
    updateComment,
    deleteComment
    }
