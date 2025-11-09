//import statements
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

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

//Routes Declaration
app.use("/api/v1/users", userRoutes)
//Route: http:localhost:8000/api/v1/users/register
export default app;