import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";

//Express identifies an error handler by parameter count (fn.length === 4).
//Never drop the unused `next` - a 3-param function is treated as normal middleware and never fires.
const errorHandler = (err, req, res, next) => {
    //Already one of ours - it carries its own statusCode.
    if(err instanceof ApiError){
        return res.status(err.statusCode).json({
            success: false,
            statusCode: err.statusCode,
            message: err.message,
            errors: err.errors
        })
    }

    //These carry no statusCode, so without translation they would all collapse to a bare 500.
    if(err instanceof mongoose.Error.CastError){
        return res.status(400).json({
            success: false,
            statusCode: 400,
            message: `Invalid ${err.path}`,
            errors: []
        })
    }

    if(err instanceof mongoose.Error.ValidationError){
        return res.status(400).json({
            success: false,
            statusCode: 400,
            message: "Validation failed",
            errors: Object.values(err.errors).map((e) => e.message)
        })
    }

    if(err?.code === 11000){
        return res.status(409).json({
            success: false,
            statusCode: 409,
            message: `${Object.keys(err.keyValue || {}).join(", ")} already exists`,
            errors: []
        })
    }

    //Anything unrecognised: log it server-side, tell the client nothing.
    console.error("UNHANDLED ERROR:", err);
    return res.status(500).json({
        success: false,
        statusCode: 500,
        message: "Internal Server Error",
        errors: []
    })
}

export { errorHandler }
