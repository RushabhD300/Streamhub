# This is a youtube clone

### File upload workflow:
1. Get the file from the user using multer.
2. Upload it temporarily on the express server
3. then upload file from the express server to Cloudinary
4. Store the url from the cloudinary in the model part of the files.
