import db from '../../db.js';
import log from '../../logger.js';
import cloudinary from '../utils/cloudinary.js';

export const createFeed = async (req, res) => {
    try {
        const { caption } = req.body;
        const currentUserId = req.user.id;

        if (!caption) {
            return res.status(400).json({message: "Caption tidak boleh kosong"});
        }

        if (!req.file) {
            return res.status(400).json({ message: "Gambar belum diinput" });
        }

        const fileStr = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`
        
        const result = await cloudinary.uploader.upload(fileStr, {
            folder: 'feed',
            transformation: [{
                aspect_ratio: "4:5",
                crop: "fill",
                gravity: "auto"
            },
            {
                quality: 'auto',
                fetch_format: 'auto'
            }]
        });

        const newFeed = await db('posts')
            .insert({
                caption: caption,
                image: result.secure_url,
                image_id: result.public_id,
                user_id: currentUserId
            })
            .returning(['id', 'user_id', 'caption', 'image', 'image_id', 'comment_count', 'like_count', 'created_at']);

        await db('users')
            .where({id: Number(currentUserId)})
            .increment('post_count', 1)
            
        res.status(200).json({
            message: "Postingan berhasil dibuat",
            data: newFeed
        })    
    } catch (error) {

        log.error("Gagal Membuat Postingan : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}

export const readAllFeeds = async (req, res) => {
    try {
        const currentUserId = req.user.id

        const followings = await db('follows')
            .where({follower_id: currentUserId})
            .select('following_id');

        const followingIds = followings.map(follow => follow.following_id);
        
        const allowedUserIds = [...followingIds, currentUserId];

        //Query request untuk paginasi
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 5;
        const skip = (page - 1) * limit;

        const totalFeedResult = await db('posts')
            .whereIn('user_id', allowedUserIds)
            .count('id as total');

        const totalFeed = Number(totalFeedResult[0].total);
        
        const totalPage = Math.ceil(totalFeed / limit);

        const postingan = db('posts')
            .join('users', 'posts.user_id', '=', 'users.id')
            .select(
                // kolom dari tabel posts
                'posts.id as post_id',
                'posts.caption',
                'posts.image as post_image',
                'posts.image_id as post_image_id',
                'posts.comment_count',
                'posts.like_count',
                'posts.created_at as post_created_at',
                'posts.updated_at as post_updated_at',

                // kolom dari tabel user
                'users.id as user_user_id',
                'users.fullname',
                'users.username',
                'users.image as user_image'
            )
            .whereIn('posts.user_id', allowedUserIds)
            .orderBy('posts.created_at', 'desc')
            .limit(limit)
            .offset(skip);

            const formatPostingan = (await postingan).map(post => ({
                id: post.post_id,
                caption: post.caption,
                image: post.post_image,
                image_id: post.post_image_id,
                comment_count: post.comment_count,
                like_count: post.like_count,
                created_at: post.post_created_at,
                updated_at: post.post_updated_at,

                // bungkus data user
                user: {
                    id: post.user_user_id,
                    fullname: post.fullname,
                    username: post.username,
                    image: post.user_image
                }
            }));

            res.status(200).json({
                message: "Get all post",
                page: page,
                limit: limit,
                total_page: totalPage,
                total_postingan: totalFeed,
                data: formatPostingan
            });

    } catch (error) {

        log.error("Gagal Menampilkan Postingan : ", error.message);
        res.status(500).json({ message: "Server Down" });
        
    }
}

export const detailFeed = async (req, res) => {
    const { id } = req.params;
    try {
        const postingan = await db('posts')
            .join('users', 'posts.user_id', '=', 'users.id')
            .where('posts.id', Number(id)) // Ambil postingan berdasarkan ID dari parameter
            .select(
                // Ambil semua kolom postingan yang dibutuhkan
                'posts.id as post_id',
                'posts.caption',
                'posts.image as post_image',
                'posts.image_id as post_image_id',
                'posts.comment_count',
                'posts.like_count',
                'posts.created_at as post_created_at',
                'posts.updated_at as post_updated_at',

                // Ambil kolom user untuk include relasi
                'users.id as user_user_id',
                'users.fullname',
                'users.username',
                'users.image as user_image'
            )
            .first();

        if (!postingan) {
            return res.status(404).json({message: "Postingan tidak ditemukan"})
        }

        const commentData = await db('comments')
            .join('users', 'comments.user_id', '=', 'users.id')
            .where('comments.post_id', Number(id))
            .select(
                'comments.id as comment_id',
                'comments.content',
                'comments.created_at as comment_created_at',
                'comments.user_id as comment_user_id',
                'users.fullname as comment_fullname',
                'users.username as comment_username',
                'users.image as comment_user_image'
            )
            .orderBy('comments.created_at', 'desc');

        const formatComments = commentData.map(comment => ({
            id: comment.comment_id,
            content: comment.content,
            created_at: comment.comment_created_at,
            user_id: comment.comment_user_id,
            user: {
                id: comment.comment_user_id,
                fullname: comment.comment_fullname,
                username: comment.comment_username,
                image: comment.comment_user_image
            }
        }));
        
        const formatPostingan = {
            id: postingan.post_id,
            caption: postingan.caption,
            image: postingan.post_image,
            image_id: postingan.post_image_id,
            comment_count: postingan.comment_count,
            like_count: postingan.like_count,
            created_at: postingan.post_created_at,
            updated_at: postingan.post_updated_at,
            user: {
                id: postingan.user_user_id,
                fullname: postingan.fullname,
                username: postingan.username,
                image: postingan.user_image
            },
            comments: formatComments
        };

        res.status(200).json({
            message: "Get detail feed",
            data: formatPostingan
        });

    } catch (error) {

        log.error("Gagal Menampilkan Detail Postingan : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}

export const deleteFeed = async (req, res) => {
    const { id } = req.params;
    try {
        const postData = await db('posts')
            .where({id: Number(id)})
            .first();

        if (!postData) {
            return res.status(404).json({message: "Postingan tidak ditemukan"})
        }
        
        if (postData.user_id != req.user.id) {
            return res.status(400).json({ message: "Anda tidak bisa menghapus postingan orang lain" })
        }

        if (postData.image_id) {
            await cloudinary.uploader.destroy(postData.image_id)
        }

        await db('posts')
            .where({id: Number(id)})
            .delete()

        res.status(200).json({ message: "Postingan berhasil dihapus" });  
    } catch (error) {

        log.error("Gagal Hapus Postingan : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}