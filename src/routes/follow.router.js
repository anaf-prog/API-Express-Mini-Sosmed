import express from 'express';
import { followUserAccount, getLimitUser, isFollowUser, unfollwoUserAccount } from '../controller/follow.controller.js';
import { AuthMiddleware } from '../middleware/auth.middleware.js';

const FollowRouter = express.Router();

FollowRouter.post('/', AuthMiddleware, followUserAccount)
FollowRouter.delete('/:unfollowUserId', AuthMiddleware, unfollwoUserAccount )
FollowRouter.get('/user', AuthMiddleware, getLimitUser)
FollowRouter.get('/:followUserId', AuthMiddleware, isFollowUser)

export default FollowRouter;