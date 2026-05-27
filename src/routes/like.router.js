import express from 'express';
import { AuthMiddleware } from '../middleware/auth.middleware.js';
import { checkLikeUser, likePostinganUser } from '../controller/like.controller.js';

const LikeRouter = express.Router();

LikeRouter.post('/:postId', AuthMiddleware, likePostinganUser)
LikeRouter.get('/:postId', AuthMiddleware, checkLikeUser)

export default LikeRouter;