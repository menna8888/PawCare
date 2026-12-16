// Member 6: يحمي عمليات إدارة الخدمات (إضافة / تعديل / حذف) من المستخدم العادي.
// يشتغل بعد middleware "protect" بتاع Member 1 (اللي بيحط المستخدم في req.user).
//
// المستخدم يعتبر Admin لو:
//   1) الإيميل بتاعه موجود في ADMIN_EMAILS جوه ملف .env  (مثال: ADMIN_EMAILS=admin@pawcare.com,other@mail.com)
//   2) أو لو الـ User model فيه حقل role وقيمته 'admin'  (اختياري)
function isAdmin(user) {
    if (!user) return false;
    if (user.role === 'admin') return true;

    const admins = (process.env.ADMIN_EMAILS || '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);

    return admins.includes(String(user.email || '').toLowerCase());
}

function adminOnly(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ message: 'Not authorized, please log in first' });
    }
    if (!isAdmin(req.user)) {
        return res.status(403).json({ message: 'Admins only: you are not allowed to manage services' });
    }
    next();
}

module.exports = { adminOnly, isAdmin };
