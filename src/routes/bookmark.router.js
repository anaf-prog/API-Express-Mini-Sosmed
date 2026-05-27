import express from 'express';
import { AuthMiddleware } from '../middleware/auth.middleware.js';
import { checkSavedPost, createBookmark } from '../controller/bookmark.controller.js';

const BookMarkRouter = express.Router();

BookMarkRouter.post('/:postId', AuthMiddleware, createBookmark)
BookMarkRouter.get('/:postId', AuthMiddleware, checkSavedPost)

export default BookMarkRouter;