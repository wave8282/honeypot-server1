// authMiddleware.js

const authMiddleware = (req, res, next) => {
    // 테스트용 인증: 'x-user-id' 헤더를 통해 사용자 ID를 확인
    const userId = req.headers['x-user-id']; 

    if (!userId) {
        return res.status(401).json({ message: '인증 정보가 없습니다.' });
    }
    
    // DB의 'id' 컬럼과 일치하도록 숫자로 변환하여 req.user에 저장
    req.user = { id: parseInt(userId, 10) }; 
    next();
};

module.exports = authMiddleware;