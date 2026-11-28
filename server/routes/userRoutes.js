import express from "express";
import {getCurrentUser} from "../controller/usercontroller.js";
import isAuth from "../middlewares/isAuth.js";
import { generateWebsiteDemo } from "../controller/websiteController.js";
const userRouter= express.Router();
userRouter.get("/me",isAuth,getCurrentUser)
userRouter.get("/gen",generateWebsiteDemo)
export default userRouter;