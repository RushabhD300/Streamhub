import mongoose from "mongoose";
import connectDB from "./db/index.js";
import dotenv from "dotenv";

dotenv.config({
    path: './env'
});

//Databse connection 
connectDB()
.then( () => {
    app.on("error", (err) => {
        console.log(`App is not able to connect to the databse: ${err}`)
    })
    app.listen(process.env.PORT || 3000, () => {
        console.log(`Server is listening to the port: ${process.env.PORT}`);
        
    })
} )
.catch((err) => {
    console.log(`Mongo DB connection Failed with error as follows: ${err}`);
    
});

//Database connection might fail so make sure to add
//try-catch block for better error -handling or 
//we can use promises - as they throw resolve and reject.

//2. Database might get migrated to the other continent or due to way too much data.
//in-either case the above process takes some time.
//So, we shall be add the delay using the async await.

//Below is hte boilerplate for connecting database:
// function connectDB(){

// }

// connectDB();
/*
import express from "express";
const app = express();
//IIFE: Profeesional way of writing IIFE
;( async () => {
    try {
        //Database connection: Database string and database name
        await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
        //App not able to listen:
        app.on("error", (error)=> {
            console.log("App is not able to connect to the Database: ", error);
            throw error
        });

        app.listen( process.env.PORT, () => {
            console.log(`App is running on PORT: ${process.env.PORT}`);
        } )
    } catch (error) {
        console.log("ERROR: ", error);
        throw error;
    }
} )()
*/