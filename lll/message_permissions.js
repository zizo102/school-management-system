// دالة محدثة لإرسال الرسائل مع التحقق من الصلاحيات
// هذه الدالة يجب دمجها في server.js

function sendMessageWithPermissions(req, res) {
    const { sender_email, receiver_id, subject, body } = req.body;

    fileDb.get("SELECT id, role FROM users WHERE email = ?", [sender_email], (err, senderRow) => {
        if (err || !senderRow) return res.status(400).json({ error: 'المرسل غير موجود' });

        fileDb.get("SELECT role FROM users WHERE id = ?", [receiver_id], (err2, receiverRow) => {
            if (err2 || !receiverRow) return res.status(400).json({ error: 'المستلم غير موجود' });

            const sender_id = senderRow.id;
            let status = 'approved';

            // التحقق من صلاحيات إرسال الرسائل
            // 1. ولي الأمر يمكنه إرسال رسائل للأساتذة والإدارة فقط
            // 2. الأستاذ يمكنه إرسال رسائل لأولياء تلاميذ الأقسام المسندة له وللإدارة
            // 3. الإدارة يمكنها إرسال رسائل للجميع

            // التحقق من صلاحيات ولي الأمر
            if (senderRow.role === 'parent') {
                // ولي الأمر لا يمكنه إرسال رسائل لولي أمر آخر
                if (receiverRow.role === 'parent') {
                    return res.status(403).json({ error: 'ليس لديك صلاحية لإرسال رسائل لولي أمر آخر. يمكنك فقط إرسال رسائل للأساتذة والإدارة' });
                }
                // رسائل ولي الأمر للأستاذ تحتاج موافقة الإدارة
                if (receiverRow.role === 'teacher') {
                    status = 'pending';
                }
            }

            // التحقق من صلاحيات الأستاذ
            if (senderRow.role === 'teacher') {
                // الأستاذ لا يمكنه إرسال رسائل لأستاذ آخر
                if (receiverRow.role === 'teacher') {
                    return res.status(403).json({ error: 'ليس لديك صلاحية لإرسال رسائل لأستاذ آخر' });
                }
            }

            // الإدارة يمكنها إرسال رسائل للجميع بدون قيود
            if (senderRow.role === 'admin') {
                status = 'approved';
            }

            // إرسال الرسالة
            fileDb.run("INSERT INTO messages (sender_id, receiver_id, subject, body, status) VALUES (?, ?, ?, ?, ?)",
                [sender_id, receiver_id, subject, body, status], function (err) {
                    if (err) {
                        res.status(500).json({ error: err.message });
                    } else {
                        res.json({ success: true, messageId: this.lastID, status: status });
                    }
                });
        });
    });
}

// تصدير الدالة للاستخدام في server.js
module.exports = sendMessageWithPermissions;
