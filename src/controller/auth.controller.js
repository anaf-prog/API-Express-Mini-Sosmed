import log from '../../logger.js';
import * as z from 'zod';
import db from '../../db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

export const RegisterUserController = async (req, res) => {
    try {
        // validasi
        const userSchema = z.object({
            fullname: z.string().min(6, "Fullname minimal 6 karakter"),
            username: z.string().min(6, "Username minimal 6 karakter"),
            email: z.email("Email harus berformat email"),
            password: z.string().min(8, "Password minimal 8 karakter"),
        });

        const validateData = userSchema.parse(req.body);

        const emailExisting = await db('users')
            .where({ email: validateData.email })
            .first();

        if (emailExisting) {
            return res.status(400).json({ message: "Email sudah terdaftar, silahkan gunakan email lain"});
        }
        
        const usernameExisting = await db('users')
            .where({ username: validateData.username})
            .first();

        if (usernameExisting) {
            return res.status(400).json({ message: "Username sudah terdaftar, silahkan gunakan username lain" });
        }
        
        // enkripsi password user
        const salt = bcrypt.genSaltSync(10);
        const hashPassword = bcrypt.hashSync(validateData.password, salt);

        // insert database
        const [newUser] = await db('users')
            .insert({
                fullname: validateData.fullname,
                username: validateData.username,
                email: validateData.email,
                password: hashPassword,
            })
            .returning(['id', 'username', 'email', 'image', 'bio', 'created_at']); // Menentukan kolom apa saja yang ingin dikembalikan

        // Ambil secret dari env
        const jwtSecret = process.env.JWTSECRET;

        // Pastikan secret tidak kosong agar tidak error saat sign
        if (!jwtSecret) {
            log.error("JWTSECRET tidak ditemukan di environment");
            return res.status(500).json({ message: "Internal Server Error" });
        }

        const token = jwt.sign(
            { id: newUser.id },
            jwtSecret,
            { expiresIn: '6d' }
        );

        log.info("Registrasi berhasil");

        return res.status(201).json({
            message: "Registrasi berhasil",
            data: newUser,
            token: token
        });

    } catch (err) {
        if (err instanceof z.ZodError) {
            log.error("Error validasi saat registrasi");

            const errors = err.issues.map((i) => i.message)
            return res.status(400).json({
                message: errors
            });
        }

        log.error("Registrasi gagal : ", err.message);
        res.status(500).json({ message: "Server Down"});
    }
}

export const LoginUserController = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email dan password wajib diisi"
            });
        }

        // Cari user berdasarkan email
        const user = await db('users').where({email: email}).first();
        log.debug("Isi user : ", user);

        if (!user) {
            return res.status(400).json({
                message: "Email belum terdaftar, silahkan melakukan registrasi"
            });
        }

        const comparePassword = bcrypt.compareSync(password, user.password);

        if (!comparePassword) {
            return res.status(400).json({
                message: "Password yang dimasukan salah"
            });
        }

        // Ambil secret dari env
        const jwtSecret = process.env.JWTSECRET;

        // Pastikan secret tidak kosong agar tidak error saat sign
        if (!jwtSecret) {
            log.error("JWTSECRET tidak ditemukan")
            throw new Error("JWTSECRET tidak ditemukan");
        }

        const token = jwt.sign(
            { id: user.id },
            jwtSecret,
            { expiresIn: '6d' }
        );

        // Hapus password dari objek user, agar tidak dibawa ke respon
        const { password: _, ...userWithoutPassword } = user;

        return res.status(200).json({
            message: "Login berhasil",
            data: userWithoutPassword,
            token: token
        })
        
    } catch (error) {
        log.error("Login gagal : ", error.message || error);
        res.status(500).json({ message: "Server Down" });
    }
}

export const GetUser = async (req, res) => {
    res.status(200).json({
        message: "Berhasil get user",
        data: req.user // req.user diambil dari auth.middleware.js
    })
}

export const GetAllUser = async (req, res) => {
    try {
        // Ambil query halaman dari request, default ke halaman 1 jika tidak ada
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.page) || 10;

        // Hitung offset (jumlah data yang dilewati)
        const offset = (page - 1) * limit;

        // Hitung total data user untuk keperluan informasi pagination di frontend
        const [{ count }] = await db('users').count('id as count');

        // Menggunakan Number() untuk mengubah hasil count menjadi tipe angka yang valid secara aman
        const totalData = Number(count);

        // Ambil data dengan limit dan offset
        const users = await db('users')
            .select('id', 'fullname', 'username', 'email', 'bio', 'image', 'following_count', 'follower_count', 'post_count', 'created_at')
            .limit(limit)
            .offset(offset);

        log.debug("Berhasil ambil semua data user dengan paginasi");

        return res.status(200).json({
            message: "Berhasil ambil semua user",
            data: { 
                current_page: page,
                limit: limit,
                total_data: totalData,
                total_pages: Math.ceil(totalData / limit),
                users
            } 
        });

    } catch (error) {
        log.error("Gagal ambil semua data user : ", error.message || error);
        res.status(500).json({ message: "Server Down" });
    }
}
