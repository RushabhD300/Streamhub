import mongoose, {isValidObjectId} from "mongoose"
import {User} from "../models/user.model.js"
import { Subscription } from "../models/subscription.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"


const toggleSubscription = asyncHandler(async (req, res) => {
    const {channelId} = req.params
    // TODO: toggle subscription

    //1. Get the channel
    //2. Finding the user is subscribed to teh given channel or not
    //3. if the user is subscribed: then unset the status to unsubscribed!!
    //4. 
    if(!isValidObjectId(channelId)){
        throw new ApiError(400, "Invalid Channel ID!!")
    }

    //a user can't subscribe to their own channel
    if(channelId === req.user?._id.toString()){
        throw new ApiError(400, "You can't subscribe to your own channel!!")
    }

    const channel = await User.findById(channelId);

    if(!channel){
        throw new ApiError(404, "Channel not found!!")
    }

    const isSubscribed = await Subscription.findOne({
        subscriber: req.user?._id,
        channel : channelId,
    });

    if(isSubscribed){
        await Subscription.findByIdAndDelete(isSubscribed?._id);

        return res
        .status(200)
        .json(
            new ApiResponse(
               200,
               {subscribed: false},
               "Unsubscribed succcessfully!!"
            )
        )
    }

    await Subscription.create({
        subscriber: req.user?._id,
        channel: channelId,
    });

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {subscribed: true},
            "Subscribed successfully!!"
        )
    )

});

// controller to return subscriber list of a channel
const getUserChannelSubscribers = asyncHandler(async (req, res) => {
    const {channelId} = req.params;

    if(!isValidObjectId(channelId)){
        throw new ApiError(400, "Invalid Channel!!");
    }

    //channelId is a const -> store the ObjectId in a new variable
    const channelObjectId = new mongoose.Types.ObjectId(channelId);

    //match the channel through channel ID
    //we need to get the subscribers: List of users
    //that we can get through users model, as subscriber
    //on Subscription table as the channel
    //destructure teh subscriber

    const subscriber = await Subscription.aggregate([
        {
            $match: {
                channel: channelObjectId
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "subscriber",
                foreignField: "_id",
                as: "subscriber",
                pipeline: [
                    {
                        $lookup: {
                            from: "subscriptions",
                            localField: "_id",
                            foreignField: "channel",
                            as: "subscribedToSubscriber",
                        },
                    },
                    {
                        //count first, while subscribedToSubscriber is still an array
                        $addFields: {
                            subscribersCount :{
                                $size: "$subscribedToSubscriber"
                            },
                        },
                    },
                    {
                        //then overwrite it with true/false: has this channel subscribed back?
                        $addFields: {
                            subscribedToSubscriber: {
                                $cond: {
                                    if: {
                                        $in :[
                                            channelObjectId,
                                            "$subscribedToSubscriber.subscriber",
                                        ],
                                    },
                                    then: true,
                                    else: false,
                                },
                            },
                        },
                    },
                ],
            },
        },
        {
            $unwind: "$subscriber"
        },
        {
            $project: {
                _id: 0,
                subscriber: {
                    _id: 1,
                    username: 1,
                    fullName: 1,
                    "avatar.url": 1,
                    subscribedToSubscriber: 1,
                    subscribersCount: 1,
                }
            }
        }
    ]);

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            subscriber,
            "Subcribers fetched successfully!!"
        )
    );

})

// controller to return channel list to which user has subscribed
const getSubscribedChannels = asyncHandler(async (req, res) => {
    const { subscriberId } = req.params;

    if(!isValidObjectId(subscriberId)){
        throw new ApiError(400, "Invalid Subscriber!!");
    }

    const subscribedChannels = await Subscription.aggregate([
        {
            $match: {
                subscriber: new mongoose.Types.ObjectId(subscriberId),
            },
        },
        {
            $lookup: {
                from: "users",
                localField: "channel",
                foreignField: "_id",
                as: "subscribedChannel",
                pipeline: [
                    {
                        $lookup: {
                            from: "videos",
                            localField: "_id",
                            foreignField: "owner",
                            as: "videos",
                        },
                    },
                    {
                        $addFields: {
                            latestVideo: {
                                $last: "$videos",
                            },
                        },
                    },
                ],
            },
        },
        {
            $unwind: "$subscribedChannel",
        },
        {
            $project: {
                _id: 0,
                subscribedChannel: {
                    _id: 1,
                    username: 1,
                    fullName: 1,
                    "avatar.url": 1,
                    latestVideo: {
                        _id: 1,
                        "videoFile.url": 1,
                        "thumbnail.url": 1,
                        owner: 1,
                        title: 1,
                        description: 1,
                        duration: 1,
                        createdAt: 1,
                        views: 1
                    },
                },
            },
        },
    ]);

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                subscribedChannels,
                "subscribed channels fetched successfully"
            )
        );

})

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}