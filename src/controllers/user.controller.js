import {asyncHandler} from '../utils/asyncHandler.js';

const registerUser = asyncHandler( async(req,res) => {
    await  res.status(201).json({
        message: "User created successfully!!"
    })
})

export {registerUser}