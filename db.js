// db.js

const mariadb = require('mariadb');
require('dotenv').config(); 

const pool = mariadb.createPool({
    host: process.env.DB_HOST, 
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    connectionLimit: 5
});

module.exports = pool;

// 연결 테스트
pool.getConnection()
    .then(conn => {
        console.log("🟢 MariaDB에 성공적으로 연결되었습니다!");
        conn.release();
    })
    .catch(err => {
        console.error("🔴 MariaDB 연결 오류:", err);
    });