//Boilerplate for routes
import {Router} from "express";
import { registerUser } from "../controllers/user.controller.js";
//Holding the state of the route in a variable
const router = Router();

//using the router state variable
router.route("/register").post(registerUser)

//Exporting the same state variable for router
export default router;