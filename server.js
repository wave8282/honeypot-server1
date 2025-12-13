// api/index.js (Vercel Serverless Function 진입점)

const express = require('express');
const dbPool = require('../db'); // 루트 폴더의 db.js 사용
const authMiddleware = require('../authMiddleware');
const cors = require('cors'); 

const app = express();
// port 정의와 app.listen 코드는 Vercel 환경에서는 필요 없습니다.

// 미들웨어 설정
app.use(cors()); 
app.use(express.json()); 


/* ==================================
   API 엔드포인트 정의 (이전 server.js 코드와 동일)
   ================================== */

// 1. 사용자 목록 조회 (GET /api/users)
app.get('/api/users', async (req, res) => {
    let conn;
    try {
        conn = await dbPool.connect(); 
        const result = await conn.query('SELECT id, nickname, email, created_at FROM users'); 
        res.json(result.rows); 
    } catch (err) {
        console.error('사용자 목록 조회 오류:', err);
        res.status(500).json({ message: '서버 오류 발생' });
    } finally {
        if (conn) conn.release();
    }
});

// 2. 내 정보 조회 (GET /api/me/info)
app.get('/api/me/info', authMiddleware, async (req, res) => {
    const userId = req.user.id; 
    let conn;
    try {
        conn = await dbPool.connect();
        const result = await conn.query('SELECT nickname, email, created_at FROM users WHERE id = $1', [userId]);
        res.json(result.rows[0] || {});
    } catch (err) {
        console.error('내 정보 조회 오류:', err);
        res.status(500).json({ message: '서버 오류 발생' });
    } finally {
        if (conn) conn.release();
    }
});

// 3. 게시글 목록 조회 (GET /api/posts)
app.get('/api/posts', async (req, res) => {
    let conn;
    try {
        conn = await dbPool.connect();
        const result = await conn.query(`
            SELECT 
                p.id, p.title, p.content, p.tag, p.likes, p.created_at, 
                u.nickname AS author_nickname
            FROM posts p
            JOIN users u ON p.author_id = u.id
            ORDER BY p.created_at DESC LIMIT 55
        `);
        res.json(result.rows);
    } catch (err) {
        console.error('게시글 목록 조회 오류:', err);
        res.status(500).json({ message: '서버 오류 발생' });
    } finally {
        if (conn) conn.release();
    }
});


// 4. 게시글 상세 정보 조회 (GET /api/posts/:id)
app.get('/api/posts/:id', async (req, res) => {
    const postId = req.params.id; 
    let conn;

    if (isNaN(parseInt(postId, 10))) {
        return res.status(400).json({ message: '유효하지 않은 게시글 ID입니다.' });
    }

    try {
        conn = await dbPool.connect();
        const result = await conn.query(`
            SELECT 
                p.id, p.title, p.content, p.tag, p.likes, p.created_at, 
                u.nickname AS author_nickname, u.id AS author_id
            FROM posts p
            JOIN users u ON p.author_id = u.id
            WHERE p.id = $1
        `, [postId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: '해당 게시글을 찾을 수 없습니다.' });
        }

        res.json(result.rows[0]);
        
    } catch (err) {
        console.error(`게시글 상세 조회 오류 (ID: ${postId}):`, err);
        res.status(500).json({ message: '서버 오류 발생' });
    } finally {
        if (conn) conn.release();
    }
});


// 5. 게시글 작성 (POST /api/posts)
app.post('/api/posts', authMiddleware, async (req, res) => {
    const authorId = req.user.id; 
    const { title, content, tag } = req.body; 

    if (!title || !content) {
        return res.status(400).json({ message: '제목과 내용은 필수입니다.' });
    }

    let conn;
    try {
        conn = await dbPool.connect();
        
        // 🚨 PostgreSQL 쿼리: $1, $2, $3, $4 사용 및 RETURNING ID로 삽입된 ID 반환
        const result = await conn.query(
            'INSERT INTO posts (title, content, tag, author_id, likes) VALUES ($1, $2, $3, $4, 0) RETURNING id',
            [title, content, tag || null, authorId] 
        );

        res.status(201).json({ 
            message: '게시글이 성공적으로 등록되었습니다.',
            // PostgreSQL은 result.rows[0].id에 삽입된 ID가 담김
            postId: result.rows[0].id
        });
        
    } catch (err) {
        console.error('게시글 작성 오류:', err);
        res.status(500).json({ message: '서버 오류: 게시글 작성 실패' });
    } finally {
        if (conn) conn.release();
    }
});

// Vercel이 Express 앱을 HTTP 요청 핸들러로 사용할 수 있도록 모듈을 내보냅니다.
module.exports = app;