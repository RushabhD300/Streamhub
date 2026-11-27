//higher-Order Function: which can accepts functions as parameter and return them.
//Promise method:
const asyncHandler = (requestHandler) => (req, res, next) => {
    Promise.resolve(
        requestHandler(req,res,next)
    ).catch(
        (err) => next(err)
    )
}

//Try catch method: actually there are 4 parameters: err, req, res, next
// const asyncHandler = (fn) => async (req,res,next) => {
//     try{
//         await fn(req,res,next)
//     }catch(err){
//         res.status(err.code || 500).json({
//             success : false,
//             message : err.message
//         })
//     }
// }


export {asyncHandler}