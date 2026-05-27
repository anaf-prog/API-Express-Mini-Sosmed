import express from 'express';
import { AuthMiddleware } from '../middleware/auth.middleware.js';
import { createComment, deleteComment } from '../controller/comment.controller.js';

const CommentRouter = express.Router();

CommentRouter.post('/', AuthMiddleware, createComment);
CommentRouter.delete('/:id', AuthMiddleware, deleteComment);

export default CommentRouter;