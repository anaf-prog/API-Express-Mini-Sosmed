import db from '../../db.js';
import log from '../../logger.js';

export const createBookmark = async (req, res) => {
    const { postId } = req.params
    const currentUserId = req.user.id

    try {
        const postData = await db('posts')
            .where({id: Number(postId)})
            .first();

        if (!postData) {
            return res.status(404).json({message: "Postingan tidak ditemukan"})
        }
        
        const checkUserBookmark = await db('bookmarks')
            .where({
                user_id: currentUserId,
                post_id: Number(postId)
            })
            .first();

        if (checkUserBookmark) {
            await db('bookmarks')
                .where({
                    user_id: currentUserId,
                    post_id: Number(postId)
                })
                .delete();

            return res.status(200).json({message: "Berhasil hapus bookmark"})    
        } 
        
        const newBookmark = await db('bookmarks')
            .insert({
                user_id: currentUserId,
                post_id: postId
            })
            .returning(['user_id', 'post_id', 'created_at'])

        return res.status(200).json({
            message: "Berhasil simpan bookmark",
            data: newBookmark
        });    
    } catch (error) {

        log.error("Gagal Membuat Bookmark : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}

export const checkSavedPost = async (req, res) => {
    try {
        const { postId } = req.params
        const currentUserId = req.user.id

        const checkSave = await db('bookmarks')
            .where({
                user_id: currentUserId,
                post_id: Number(postId)
            })
            .first();

        if (checkSave) {
            return res.status(200).json({data: true})
        }   
        
        return res.status(200).json({ data: false })
        
    } catch (error) {
        
        log.error("Gagal Cek Bookmark : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}