//Boilerplate for routes
import {Router} from "express";
import { changePassword, 
        generatenewRefreshToken, 
        getUser, 
        getUserChannelProfile, 
        getWatchHistory, 
        loginUser, 
        logoutUser, 
        registerUser, 
        updateAccountDetails, 
        updateCoverImage, 
        updateUserAvatar 
    } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
//Holding the state of the route in a variable
const router = Router();

//using the router state variable
router.route("/register").post(
    upload.fields([
        {
            name: "avatar",
            maxCount: 1
        },
        {
            name: "coverImage",
            maxCount: 1
        }
    ]),
    registerUser
)

router.route("/login").post(
    loginUser
)

//secured routes
router.route("/logout").post(
    verifyJWT,
    logoutUser
)

router.route("/refresh-token").post(
    generatenewRefreshToken
)

router.route("/change-password").post(
    verifyJWT,
    changePassword
)

router.route("/current-user").get(
    verifyJWT,
    getUser
)

router.route("/update-account").patch(
    verifyJWT,
    updateAccountDetails
)

router.route("/avatar").patch(
    verifyJWT,
    upload.single("avatar"),
    updateUserAvatar
)

router.route("/cover-image").patch(
    verifyJWT,
    upload.single("coverImage"),
    updateCoverImage
)

router.route("/c/:username").get(
    verifyJWT,
    getUserChannelProfile
)

router.route("/watch-history").get(
    verifyJWT,
    getWatchHistory
)
//Exporting the same state variable for router
export default router;