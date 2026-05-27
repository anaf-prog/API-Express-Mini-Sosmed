import log from '../../logger.js';
import db from '../../db.js';
import * as z from 'zod';
import cloudinary  from '../utils/cloudinary.js';

export const getUserByUsername = async (req, res) => {

    // username pada req.params diambil dari parameter user.router.js
    const { username } = req.params

    try {

        const user = await db('users')
            .where({username: username})
            .first();

        if (!user) {
            return res.status(404).json({
                message: "Username tidak ditemukan"
            });
        }

        // ambil semua postingan punya user
        const posts = await db('posts')
            .where({user_id: user.id})
            .orderBy('created_at', 'desc');

        const userBookmarks = await db('bookmarks')
            .join('posts', 'bookmarks.post_id', '=', 'posts.id')
            .where('bookmarks.user_id', user.id)
            .select('posts.*')
            .orderBy('bookmarks.created_at', 'desc');

        // hilangkan password dan image_id dari response    
        const {
            password: unusedPassword,
            image_id: unusedImageId,
            ...userWithoutSensitiveData
        } = user;

        const finalUserData = {
            ...userWithoutSensitiveData,
            postingan: posts, // Menyertakan array postingan user
            bookmark: userBookmarks
        };

        res.status(200).json({
            message: "Detail user",
            data: finalUserData
        })
        
    } catch (error) {

        log.error("Other Error : ", error.message || error);
        res.status(500).json({ message: "Server Down" });
    }

}

export const getSearchUser = async (req, res) => {
    const { username } = req.query

    if (!username) {
        return res.status(400).json({
            message: "Parameter quey username belum diisi"
        });
    }

    const user = await db('users')
        .where('username', 'ilike', `%${username}%`)
        .select('id', 'username', 'fullname', 'image');
    
    if (user.length === 0) {
        return res.status(404).json({ message: "Username tidak ditemukan" })
    }
    
    res.status(200).json({
        message: "Searching user",
        data: user
    });
}

export const updateUser = async (req, res) => {
    try {
        // validasi
        const userSchema = z.object({
            fullname: z.string().min(6, "Fullname minimal 6 karakter"),
            username: z.string().min(6, "Username minimal 6 karakter"),
            bio: z.string().min(10, "Biodata minimal 10 karakter")
        });

        const validateData = userSchema.parse(req.body);

        const currentUser = await db('users')
            .where({ username: validateData.username })
            .first();

        if (currentUser) {
            return res.status(400).json({
                message: "Username sudah digunakan, silahkan gunakan username lain"
            });
        }

        const updateUser = await db('users')
            .where({ id: req.user.id })
            .update({
                bio: validateData.bio,
                username: validateData.username,
                fullname: validateData.fullname,
                updated_at: db.fn.now()
            })
            .returning(['id', 'fullname', 'username', 'email', 'email', 'image', 'image_id', 'following_count', 'follower_count', 'post_count', 'updated_at']);
            
        return res.status(200).json({
            message: "Update user berhasil",
            data: updateUser
        })

    } catch (error) {

        if (error instanceof z.ZodError) {
            log.error("Error validasi saat update user");

            const errors = error.issues.map((i) => i.message)
            return res.status(400).json({
                message: errors
            });
        }

        log.error("Gagal Update User : ", error.message);
        res.status(500).json({ message: "Server Down" });
        
    }
}

export const updateAvatar = async (req, res) => {
    try {

        if (!req.file) {
            return res.status(400).json({
                message: "Belum ada gambar yang diinput"
            });
        }

        const currentUser = await db('users')
            .where({ id: req.user.id })
            .first();

        if (currentUser.image_id) {
            await cloudinary.uploader.destroy(currentUser.image_id);
        }
        
        const fileStr = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`

        const result = await cloudinary.uploader.upload(fileStr, {
            folder: 'avatar',
            transformation: [{
                width: 300,
                height: 300
            }]
        })

        const updateUser = await db('users')
            .where({ id: req.user.id })
            .update({
                image: result.secure_url,
                image_id: result.public_id,
                updated_at: db.fn.now()
            })
            .returning(['id', 'fullname', 'username', 'email', 'email', 'image', 'image_id', 'following_count', 'follower_count', 'post_count', 'updated_at']);
        
        return res.status(200).json({
            message: "Update photo profile berhasil",
            data: updateUser
        });
    } catch (error) {

        log.error("Gagal Upload Photo : ", error.message);
        res.status(500).json({ message: "Server Down" });
        
    }
}