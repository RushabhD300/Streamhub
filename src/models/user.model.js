import mongoose, {Schema} from "mongoose";

const userSchema = new Schema({
    username : {
        type: String,
        required: true,
        lowercase: true,
        unique: true,
        trim: true,
        index: true
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        unique: true,
        trim: true
    },
    fullName: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        index: true
    },
    avatar: {
        type: String, //adding the cloudinary url to it.
        required: true
    },
    coverImage: {
        type: String,
    },
    watchHistory: [
        {
            type: Schema.Types.ObjectId,
            ref: 'Video'
        },
    ],
    password: {
        type: String,
        required: [true, 'PAssword is required!!']
    },
    refreshToken: {
        type: String,
        required: true
    }
    },
    {
    timestamps: true
    }
);

export const User = mongoose.model('User', 'userSchema');