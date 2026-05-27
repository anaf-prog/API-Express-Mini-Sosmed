import db from '../../db.js';
import log from '../../logger.js';

export const likePostinganUser = async (req, res) => {
    const currentUserId = req.user.id
    const { postId } = req.params

    try {
        
        const postData = await db('posts')
            .where({id: Number(postId)})
            .first()

        if (!postData) {
            return res.status(404).json({message: "Postingan tidak ditemukan"})
        } 

        const checkLike = await db('likes')
            .where({
                user_id: currentUserId,
                post_id: Number(postId)
            })
            .first()

        if (checkLike) {
            await db('likes')
                .where({
                    user_id: currentUserId,
                    post_id: Number(postId)
                })
                .delete();

            await db('posts')
                .where({id: Number(postId)})
                .decrement('like_count', 1) 
                
            return res.status(200).json({message: "Unlike postingan berhasil"})    
        }    
        
        const newLike = await db('likes')
            .insert({
                user_id: currentUserId,
                post_id: Number(postId)
            })
            .returning(['user_id', 'post_id', 'created_at'])

        await db('posts')
            .where({id: Number(postId)})
            .increment('like_count', 1) 
            
        return res.status(200).json({
            message: "Berhasil like postingan",
            data: newLike
        });    

    } catch (error) {
        
        log.error("Gagal Like Postingan : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}

export const checkLikeUser = async (req, res) => {
    const { postId } = req.params;
    const currentUserId = req.user.id;
    try {
        const postData = await db('posts')
            .where({id: postId})
            .first();

        if (!postData) {
            return res.status(404).json({message: "Postingan tidak ditemukan"})
        }

        const checkLike = await db('likes')
            .where({
                user_id: currentUserId,
                post_id: Number(postId)
            })
            .first();

        if (checkLike) {
            return res.status(200).json({
                data: true
            })
        }   
        
        return res.status(200).json({
            data: false
        })

    } catch (error) {
        
        log.error("Gagal Cek Like Postingan : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}