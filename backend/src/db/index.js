import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async () =>{
    try {
        const connectionInstance = await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`);
        console.log(`\n MONGODB connected!! DB HOST: ${connectionInstance.connection.host}`); //try to print the connectionInstance
    } catch (err) {
        console.log(`MongoDB Connection error: ${err.name}, ${err.message}, ${err.reason}`);
        process.exit(1);
    }
}

export default connectDB;