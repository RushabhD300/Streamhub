//Boilerplate for routes
import {Router} from "express";
import { registerUser } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
//Holding the state of the route in a variable
const router = Router();

//using the router state variable
router.route("/register").post(
    upload.fields(
        {
            name: "avatar",
            count: 1
        },
        {
            name: "coverImage",
            count: 1
        }
    ),
    registerUser
)

//Exporting the same state variable for router
export default router;