import { ApiError } from "./ApiError.js";

//doc.owner and userId are BSON ObjectId instances, so === compares references and is
//always false - even for the true owner. String() also survives .lean(), where ids are
//already plain strings and .equals() would be undefined.
const assertOwner = (doc, userId, label = "resource") => {
    if(String(doc.owner) !== String(userId)){
        throw new ApiError(403, `You are not allowed to modify this ${label}`);
    }
}

export { assertOwner }
