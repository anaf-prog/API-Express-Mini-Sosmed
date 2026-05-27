import express from 'express';
import { GetAllUser, GetUser, LoginUserController, RegisterUserController } from '../controller/auth.controller.js';
import { AuthMiddleware } from '../middleware/auth.middleware.js';

const AuthRouter = express.Router();

AuthRouter.post('/register', RegisterUserController);
AuthRouter.post('/login', LoginUserController);
AuthRouter.get('/me', AuthMiddleware, GetUser);
AuthRouter.get('/all', AuthMiddleware, GetAllUser);

export default AuthRouter;