import db from '../../db.js';
import log from '../../logger.js';

export const createComment = async (req, res) => {
    try {
        const currentUserId = req.user.id

        const { postId, content } = req.body

        if (!postId || !content) {
            return res.status(400).json({message: "PostId dan content tidak boleh kosong"})
        }

        const postData = await db('posts')
            .where({id: Number(postId)})
            .first()

        if (!postData) {
            return res.status(404).json({message: "Postingan tidak ditemukan"})
        }    

        const newComment = await db('comments')
            .insert({
                user_id: Number(currentUserId),
                post_id: Number(postId),
                content: content
            })
            .returning(['id', 'user_id', 'post_id', 'content', 'created_at']);

        await db('posts')
            .where({id: Number(postId)})
            .increment('comment_count', 1) 

        res.status(200).json({
            message: "Comment berhasil",
            data: newComment
        });

    } catch (error) {

        log.error("Gagal Membuat Komentar : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}

export const deleteComment = async (req, res) => {
    const { id } = req.params
    const currentUserId = req.user.id
    try {
        const comment = await db('comments')
            .where({id: Number(id)})
            .first()

        if (!comment) {
            return res.status(404).json({message: "Comment tidak ditemukan"})
        }
        
        if (comment.user_id != currentUserId) {
            return res.status(400).json({ message: "Anda tidak bisa menghapus komentar user lain"})
        }

        await db('comments')
            .where({id: Number(id)})
            .delete()

        await db('posts')
            .where({id: Number(id)})
            .decrement('comment_count', 1)
            
        return res.status(200).json({message: "Delete comment berhasil"})    
    } catch (error) {

        log.error("Gagal Hapus Komentar : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}