//import statements
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/error.middleware.js";
import { ApiError } from "./utils/ApiError.js";

//initialization of app
const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}));

app.use(express.json({
    limit: "24kb"
}))

app.use(express.urlencoded({
    extended: true,
    limit: "24kb"
}));

app.use(express.static("public"));

app.use(cookieParser());


//Routes Import
import userRoutes from './routes/user.routes.js'
import healthcheckRouter from "./routes/healthcheck.routes.js"
import tweetRouter from "./routes/tweet.routes.js"
import subscriptionRouter from "./routes/subscription.routes.js"
import videoRouter from "./routes/video.routes.js"
import commentRouter from "./routes/comment.routes.js"
import likeRouter from "./routes/like.routes.js"
import playlistRouter from "./routes/playlist.routes.js"
import dashboardRouter from "./routes/dashboard.routes.js"

//Routes Declaration
app.use("/api/v1/users", userRoutes)
app.use("/api/v1/healthcheck", healthcheckRouter)
app.use("/api/v1/tweets", tweetRouter)
app.use("/api/v1/subscriptions", subscriptionRouter)
app.use("/api/v1/videos", videoRouter)
app.use("/api/v1/comments", commentRouter)
app.use("/api/v1/likes", likeRouter)
app.use("/api/v1/playlist", playlistRouter)
app.use("/api/v1/dashboard", dashboardRouter)

//Route: http:localhost:8000/api/v1/users/register

//Nothing matched: without this, Express serves an HTML "Cannot GET /x" page instead of JSON.
//Must sit after the routes but before errorHandler.
app.use((req, res, next) => {
    next(new ApiError(404, `Route ${req.originalUrl} not found`))
})

//Error handler: must be registered AFTER every route, or it never sees their errors.
app.use(errorHandler)

export default app;