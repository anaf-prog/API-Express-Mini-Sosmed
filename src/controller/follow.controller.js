import db from '../../db.js';
import log from '../../logger.js';

export const followUserAccount = async (req, res) => {

    const currentUserId = req.user.id

    const { followUserId } = req.body

    if (Number(currentUserId) === Number(followUserId)) {
        return res.status(400).json({
            message: "Tidak bisa follow akun sendiri"
        });
    }

    const otherUserId = await db('users')
        .where({ id: Number(followUserId) })
        .first();

    if (!otherUserId) {
        return res.status(404).json({
            message: "User id tidak ditemukan"
        });
    }
    
    const isFollowUser = await db('follows')
        .where({
            follower_id: Number(currentUserId),
            following_id: Number(followUserId)
        })
        .first();

    if (isFollowUser) {
        return res.status(400).json({
            message: "User sudah pernah di follow"
        });
    }
    
    try {
        const follow = await db('follows')
            .insert({
                follower_id: Number(currentUserId),
                following_id: Number(followUserId)
            })
            .returning(['follower_id', 'following_id', 'created_at'])
        
        await db('users')
            .where({
                id: currentUserId
            })
            .increment('following_count', 1);
            
        await db('users')
            .where({
                id: followUserId
            })
            .increment('follower_count', 1);
            
        return res.status(200).json({
            message: "Follow User Berhasil",
            data: follow
        })    
             
    } catch (error) {

        log.error("Gagal Follow User : ", error.message);
        res.status(500).json({ message: "Server Down" });
        
    }
}

export const unfollwoUserAccount = async(req, res) => {
    const { unfollowUserId } = req.params
    const currentUserId = req.user.id

    const userUnfollow = await db('users')
        .where({id: Number(unfollowUserId)})
        .first()

    if (!userUnfollow) {
        return res.status(404).json({
            message: "User tidak ditemukan"
        })
    }
    
    try {
        // Memastikan relasi follow-nya memang ada sebelum dihapus
        const isFollowing = await db('follows')
            .where({
                follower_id: Number(currentUserId),   // Anda sebagai pengikut
                following_id: Number(unfollowUserId)  // Target yang ingin diunfollow
            })
            .first();

        if (!isFollowing) {
            return res.status(400).json({
                message: "Anda belum mem-follow user ini"
            });
        }

        await db('follows')
            .where({
                follower_id: Number(currentUserId),
                following_id: Number(unfollowUserId)
            })
            .delete();

        // Menurunkan (decrement) jumlah counter masing-masing user
        await db('users')
            .where({ id: Number(currentUserId) })
            .decrement('following_count', 1);

        await db('users')
            .where({ id: Number(unfollowUserId) })
            .decrement('follower_count', 1);

        return res.status(200).json({
            message: "Unfollow User Berhasil"
        });

    } catch (error) {
        log.error("Gagal Unfollow User : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}

export const getLimitUser = async(req, res) => {
    try {
        const currentUserId = req.user.id

        const followedUser = await db('follows')
            .where('follower_id', currentUserId)
            .select('following_id');

        const followedIds = followedUser.map(f => f.following_id); 

        const users = await db('users')
            .whereNotIn('id', [...followedIds, currentUserId])
            .select('id', 'image', 'fullname', 'username')
            .orderBy('created_at', 'desc')
            .limit(5);

        res.status(200).json({
            message: "5 user yang belum di-follow",
            data: users
        });
    } catch (error) {
        log.error("Gagal menampilkan user : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}

export const isFollowUser = async(req, res) => {
    const { followUserId } = req.params
    const currentUserId = req.user.id

    try {
        const checkFollowUserId = await db('users')
            .where({id: Number(followUserId)})
            .first();

        if (!checkFollowUserId) {
            return res.status(404).json({message: "User tidak ditemukan"})
        }    

        const isFollowUserData = await db('follows')
            .where({
                follower_id: Number(currentUserId),
                following_id: Number(followUserId)
            })
            .first();

        if (isFollowUserData) {
            return res.status(200).json({data: true})
        }  
        
        return res.status(200).json({ data: false })
    } catch (error) {

        log.error("Gagal cek follow user : ", error.message);
        res.status(500).json({ message: "Server Down" });
    }
}