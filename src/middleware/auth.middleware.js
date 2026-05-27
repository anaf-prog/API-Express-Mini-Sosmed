import jwt from 'jsonwebtoken';
import db from '../../db.js';
import log from '../../logger.js';

export const AuthMiddleware = async (req, res, next) => {
    const jwtSecret = process.env.JWTSECRET

    if (!jwtSecret) {
        log.error("JWTSECRET tidak ditemukan")
        throw new Error("JWTSECRET tidak ditemukan");
    }

    try {
        const header = req.headers.authorization;
        log.debug("Isi header : ", header);

        // Cek apakah header ada DAN diawali dengan "Bearer "
        if (!header || !header.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authorization Error, Token belum diinput"
            });
        }

        const token = header.split(" ")[1];
        log.debug("Isi token : ", token);

        // Cek apakah setelah displit, tokennya benar-benar ada (bukan string kosong)
        if (!token || token === "") {
            return res.status(401).json({
                message: "Authorization Error, Token kosong"
            });
        }

        const decode = jwt.verify(token, jwtSecret);

        // Validasi: Pastikan decode adalah object dan bukan string agar editor tidak error
        if (typeof decode === 'string' || !decode.id) {
            return res.status(401).json({
                message: "Token tidak valid"
            });
        }

        const currentUser = await db('users')
            .where({id: decode.id})
            .first();

        /* data yang akan dikirim ke auth.controller.js  */
        req.user = {
            id: currentUser.id,
            fullname: currentUser.fullname,
            username: currentUser.username,
            email: currentUser.email,
            image: currentUser.image,
            bio: currentUser.bio,
            createdAt: currentUser.created_at
        }

        next()
        
    } catch (error) {

        log.error("Other Error : ", error.message || error);
        res.status(500).json({ message: "Server Down" });
        
    }
}
