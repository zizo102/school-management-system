/* Student Profile Modal Logic */

let editMode = true;
let currentModalFile = null;
let currentStudentId = null;
let isParentView = false;

const sections = [
    {
        id: 'admin', title: '1️⃣ المعلومات الإدارية', borderClass: '', icon: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
        fields: [
            { key: 'fullName', label: 'الاسم واللقب', type: 'text', icon: 'user', ph: 'أدخل الاسم', disabled: true },
            { key: 'birthDate', label: 'تاريخ الميلاد', type: 'date', icon: 'calendar', ph: '', disabled: true },
            { key: 'birthPlace', label: 'مكان الميلاد', type: 'text', icon: 'mapPin', ph: 'مكان الميلاد' },
            { key: 'gender', label: 'الجنس', type: 'select', icon: 'baby', ph: '', disabled: true, options: [{ v: '', l: 'اختر الجنس' }, { v: 'ذكر', l: 'ذكر' }, { v: 'أنثى', l: 'أنثى' }] },
            { key: 'schoolId', label: 'رقم التعريف المدرسي', type: 'text', icon: 'badge', ph: 'رقم التعريف', disabled: true },
            { key: 'phone', label: 'رقم الهاتف', type: 'tel', icon: 'phone', ph: 'رقم الهاتف' },
            { key: 'fullAddress', label: 'العنوان الكامل', type: 'textarea', icon: 'home', ph: 'العنوان الكامل', full: true },
            { key: 'healthStatus', label: 'الحالة الصحية العامة', type: 'textarea', icon: 'heart', ph: 'وصف الحالة الصحية', full: true }
        ]
    },
    {
        id: 'identity', title: '2️⃣ وثائق الهوية', borderClass: 'border-blue', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
        files: ['شهادة الميلاد', 'بطاقة التعريف الوطنية', 'صور شمسية']
    },
    {
        id: 'guardian', title: '3️⃣ معلومات الولي', borderClass: 'border-green', icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        fields: [
            { key: 'guardianName', label: 'اسم ولقب الولي', type: 'text', icon: 'user', ph: 'الاسم الكامل للولي', disabled: true },
            { key: 'guardianRelation', label: 'صلة القرابة', type: 'text', icon: 'users', ph: 'أب / أم / ...' },
            { key: 'guardianJob', label: 'المهنة', type: 'text', icon: 'briefcase', ph: 'المهنة' },
            { key: 'guardianWorkplace', label: 'مكان العمل', type: 'text', icon: 'building', ph: 'مكان العمل' },
            { key: 'guardianPhone', label: 'رقم هاتف الولي', type: 'tel', icon: 'phone', ph: 'رقم الهاتف' },
            { key: 'guardianAddress', label: 'عنوان السكن', type: 'textarea', icon: 'home', ph: 'العنوان الكامل', full: true }
        ]
    },
    {
        id: 'health', title: '4️⃣ الملف الصحي', borderClass: 'border-red', icon: '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>',
        files: ['شهادة طبية', 'دفتر التلقيح', 'فصيلة الدم']
    },
    {
        id: 'boarding', title: '5️⃣ نصف داخلي / داخلي', borderClass: 'border-teal', icon: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3z"/><path d="M21 15v7"/>',
        files: ['طلب نصف داخلي / داخلي', 'شهادة عمل الولي', 'كشف الراتب']
    },
    {
        id: 'special', title: '6️⃣ وثائق خاصة', borderClass: 'border-pink', icon: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
        files: ['شهادة إعاقة (إن وجدت)', 'حكم حضانة (إن وجد)', 'شهادة كفالة (إن وجدت)', 'وثائق أخرى']
    }
];

let fieldData = {};
let fileData = {};
let originalFieldKeys = new Set();
let originalFileKeys = new Set();
let openSections = new Set([0]);

const svgIcons = {
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    mapPin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>',
    heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    badge: '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76z"/><path d="M9 12l2 2 4-4"/>',
    baby: '<circle cx="12" cy="12" r="10"/><path d="M9 12h.01M15 12h.01"/><path d="M10 16s.5 1 2 1 2-1 2-1"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
    zoom: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/><path d="M11 8v6M8 11h6"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/>',
};

function spSvg(name, w = 15) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:' + w + 'px;height:' + w + 'px;flex-shrink:0">' + (svgIcons[name] || '') + '</svg>';
}

function spGetFileExtension(name) { return name.split('.').pop().toLowerCase(); }
function spGetFileTypeClass(name) {
    const ext = spGetFileExtension(name);
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext)) return 'img';
    if (ext === 'pdf') return 'pdf';
    if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) return 'doc';
    return 'other';
}
function spGetFileTypeLabel(name) {
    const ext = spGetFileExtension(name);
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext)) return 'صورة';
    if (ext === 'pdf') return 'PDF';
    if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) return 'مستند';
    return ext.toUpperCase();
}
function spGetFileTypeIcon(name) {
    const cls = spGetFileTypeClass(name);
    if (cls === 'img') return spSvg('image', 24);
    if (cls === 'pdf') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:24px;height:24px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15h2v2H9z"/></svg>';
    if (cls === 'doc') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:24px;height:24px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>';
    return spSvg('file', 24);
}
function spFormatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
}
function spFormatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('ar-DZ', { year: 'numeric', month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' });
}
function spIsImageFile(name) {
    const ext = spGetFileExtension(name);
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext);
}

function buildSpSections() {
    const area = document.getElementById('spSectionsArea');
    if (!area) return;
    let html = '';

    sections.forEach((sec, idx) => {
        const isOpen = openSections.has(idx);
        html += '<div class="cv-section">';
        html += '<button class="section-btn ' + (isOpen ? 'open' : '') + '" id="spSecBtn' + idx + '" onclick="toggleSpSection(' + idx + ')">';
        html += '<div class="section-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px">' + sec.icon + '</svg></div>';
        html += '<span class="section-title">' + sec.title + '</span>';

        if (sec.files) {
            let uploaded = 0;
            sec.files.forEach(function (_, fi) { const fk = sec.id + '_' + fi; if (fileData[fk] && fileData[fk].uploaded) uploaded++; });
            if (uploaded > 0) {
                html += '<span style="background:rgba(34,197,94,0.15);color:#16a34a;font-size:11px;padding:2px 8px;border-radius:8px;font-weight:700">' + uploaded + '/' + sec.files.length + '</span>';
            }
        }

        html += '<svg class="section-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px"><path d="M6 9l6 6 6-6"/></svg>';
        html += '</button>';
        html += '<div class="section-body ' + (isOpen ? 'show' : '') + '" id="spSecBody' + idx + '">';
        html += '<div class="section-inner"><div class="section-border ' + sec.borderClass + '" id="spSecContent' + idx + '">';

        if (sec.fields) {
            if (editMode) {
                html += '<div class="form-grid">';
                sec.fields.forEach(function (f) {
                    fieldData[f.key] = fieldData[f.key] || '';
                    const isFieldLocked = isParentView && (f.disabled || originalFieldKeys.has(f.key));
                    const disabledAttr = isFieldLocked ? 'disabled' : '';
                    html += '<div class="form-group ' + (f.full ? 'full' : '') + '">';
                    html += '<label class="form-label">' + spSvg(f.icon) + ' ' + f.label + '</label>';
                    if (f.type === 'select') {
                        html += '<select class="form-input" id="spField_' + f.key + '" onchange="onSpFieldChange(\'' + f.key + '\',this.value)" ' + disabledAttr + '>';
                        f.options.forEach(function (o) { html += '<option value="' + o.v + '" ' + (fieldData[f.key] === o.v ? 'selected' : '') + '>' + o.l + '</option>'; });
                        html += '</select>';
                    } else if (f.type === 'textarea') {
                        html += '<textarea class="form-input" id="spField_' + f.key + '" placeholder="' + f.ph + '" oninput="onSpFieldChange(\'' + f.key + '\',this.value)" ' + disabledAttr + '>' + fieldData[f.key] + '</textarea>';
                    } else {
                        html += '<input class="form-input" type="' + f.type + '" id="spField_' + f.key + '" placeholder="' + f.ph + '" value="' + fieldData[f.key] + '" oninput="onSpFieldChange(\'' + f.key + '\',this.value)" ' + disabledAttr + '>';
                    }
                    html += '</div>';
                });
                html += '</div>';
            } else {
                sec.fields.forEach(function (f) {
                    const val = fieldData[f.key] || '';
                    html += '<div class="view-field">';
                    html += spSvg(f.icon);
                    html += '<div class="view-field-content">';
                    html += '<div class="view-field-label">' + f.label + '</div>';
                    if (val) {
                        let display = val;
                        if (f.type === 'date' && val) { try { display = new Date(val).toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { } }
                        html += '<div class="view-field-value">' + display + '</div>';
                    } else {
                        html += '<div class="view-field-empty">غير محدد</div>';
                    }
                    html += '</div></div>';
                });
            }
        }

        if (sec.files) {
            if (editMode) {
                sec.files.forEach(function (fname, fi) {
                    const fkey = sec.id + '_' + fi;
                    fileData[fkey] = fileData[fkey] || { uploaded: false, name: '', size: 0, type: '', dataUrl: '', date: null };
                    const fd = fileData[fkey];

                    html += '<div class="file-item ' + (fd.uploaded ? 'has-file' : '') + '">';
                    html += '<div class="file-header">';
                    html += spSvg('upload', 14);
                    html += '<span>' + fname + '</span>';
                    if (fd.uploaded) {
                        html += '<div class="file-status done"><div class="dot"></div> تم الرفع</div>';
                    } else {
                        html += '<div class="file-status pending"><div class="dot"></div> غير مرفق</div>';
                    }
                    html += '</div>';

                    if (fd.uploaded) {
                        html += '<div class="file-preview-card">';
                        html += '<div class="file-preview-inner">';
                        html += '<div class="file-thumb-wrap" onclick="openSpModal(\'' + fkey + '\')">';
                        if (fd.dataUrl && spIsImageFile(fd.name)) {
                            html += '<img src="' + fd.dataUrl + '" alt="' + fd.name + '">';
                        } else {
                            html += '<div class="file-type-icon ' + spGetFileTypeClass(fd.name) + '">' + spGetFileTypeIcon(fd.name) + '</div>';
                        }
                        html += '<div class="zoom-icon">' + spSvg('zoom', 24) + '</div>';
                        html += '</div>';

                        html += '<div class="file-details">';
                        html += '<div class="file-detail-name">' + fd.name + '</div>';
                        html += '<div class="file-detail-meta">';
                        html += '<span class="file-meta-tag type-tag">' + spGetFileTypeLabel(fd.name) + '</span>';
                        html += '<span class="file-meta-tag size-tag">' + spFormatFileSize(fd.size) + '</span>';
                        if (fd.date) html += '<span class="file-meta-tag date-tag">' + spFormatDate(fd.date) + '</span>';
                        html += '</div></div>';

                        html += '<div class="file-actions">';
                        html += '<button class="file-action-btn view-btn" title="عرض" onclick="openSpModal(\'' + fkey + '\')">' + spSvg('eye', 16) + '</button>';
                        html += '<button class="file-action-btn download-btn" title="تحميل" onclick="downloadSpFile(\'' + fkey + '\')">' + spSvg('download', 16) + '</button>';
                        if (!(isParentView && originalFileKeys.has(fkey))) {
                            html += '<button class="file-action-btn delete-btn" title="حذف" onclick="deleteSpFile(\'' + fkey + '\')">' + spSvg('trash', 16) + '</button>';
                        }
                        html += '</div></div>';
                        html += '<div class="file-preview-bar">';
                        html += '<span>' + spGetFileExtension(fd.name).toUpperCase() + ' • ' + spFormatFileSize(fd.size) + '</span>';
                        html += '<div class="preview-badge">' + spSvg('check', 12) + ' جاهز</div>';
                        html += '</div></div>';

                        html += '<div style="padding:0 14px 12px;position:relative">';
                        if (isParentView && originalFileKeys.has(fkey)) {
                            html += '<span style="font-size:12px;color:#718096;display:block;text-align:center;padding:10px;background:#f8fafc;border-radius:10px">🔒 تم الرفع مسبقاً ولا يمكن تغييره</span>';
                        } else {
                            html += '<div class="file-upload-zone" style="padding:10px;border-width:1px;border-color:#e2e8f0">';
                            html += '<input type="file" onchange="onSpFileChange(\'' + fkey + '\',\'' + fname + '\',this)">';
                            html += '<span style="font-size:12px;color:#718096">📎 إعادة رفع ملف جديد</span>';
                            html += '</div>';
                        }
                        html += '</div>';
                    } else {
                        html += '<div class="file-upload-zone" id="spDropzone_' + fkey + '" ondragover="handleSpDragOver(event,\'' + fkey + '\')" ondragleave="handleSpDragLeave(event,\'' + fkey + '\')" ondrop="handleSpDrop(event,\'' + fkey + '\',\'' + fname + '\')">';
                        html += '<input type="file" onchange="onSpFileChange(\'' + fkey + '\',\'' + fname + '\',this)">';
                        html += '<div class="upload-icon">' + spSvg('upload', 20) + '</div>';
                        html += '<div class="upload-text"><strong>اضغط لاختيار ملف</strong> أو اسحب الملف هنا</div>';
                        html += '<div class="upload-hint">PDF, JPG, PNG, DOC - الحد الأقصى 10MB</div>';
                        html += '</div>';
                    }
                    html += '</div>';
                });
            } else {
                html += '<div class="files-gallery">';
                sec.files.forEach(function (fname, fi) {
                    const fkey = sec.id + '_' + fi;
                    const fd = fileData[fkey] || { uploaded: false };

                    if (fd.uploaded) {
                        html += '<div class="gallery-card" onclick="openSpModal(\'' + fkey + '\')">';
                        html += '<div class="gallery-thumb">';
                        if (fd.dataUrl && spIsImageFile(fd.name)) {
                            html += '<img src="' + fd.dataUrl + '" alt="' + fd.name + '">';
                        } else {
                            html += '<div class="file-type-icon ' + spGetFileTypeClass(fd.name) + '" style="width:48px;height:48px;border-radius:12px">' + spGetFileTypeIcon(fd.name) + '</div>';
                        }
                        html += '</div>';
                        html += '<div class="gallery-info">';
                        html += '<div class="gallery-label">' + fname + '</div>';
                        html += '<div class="gallery-status done"><div class="dot" style="width:5px;height:5px;border-radius:50%;background:#16a34a"></div> ' + fd.name + '</div>';
                        html += '</div></div>';
                    } else {
                        html += '<div class="gallery-card empty">';
                        html += '<div class="gallery-thumb">' + spSvg('upload', 24) + '</div>';
                        html += '<div class="gallery-info">';
                        html += '<div class="gallery-label">' + fname + '</div>';
                        html += '<div class="gallery-status pending"><div class="dot" style="width:5px;height:5px;border-radius:50%;background:#ea580c"></div> غير مرفق</div>';
                        html += '</div></div>';
                    }
                });
                html += '</div>';
            }
        }

        html += '</div></div></div></div>';
    });

    if (editMode) {
        html += '<button class="save-btn" onclick="saveSpData()">';
        html += '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px;height:20px"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/></svg>';
        html += ' حفظ الاستمارة</button>';
    }

    const year = new Date().getFullYear();
    html += '<div class="cv-footer">';
    html += '<div>' + spSvg('badge', 14) + ' استمارة تسجيل تلميذ - السنة الدراسية ' + year + '/' + (year + 1) + '</div>';
    html += '<p>جميع المعلومات سرية ولا تستخدم إلا لأغراض إدارية</p>';
    html += '</div>';

    area.innerHTML = html;
}

function onSpFileChange(fkey, fname, input) {
    const file = input.files[0];
    if (!file) return;
    const fd = { uploaded: true, name: file.name, size: file.size, type: file.type, dataUrl: '', date: new Date() };
    const reader = new FileReader();
    reader.onloadend = function () {
        fd.dataUrl = reader.result;
        fileData[fkey] = fd;
        updateSpProgress();
        buildSpSections();
    };
    reader.readAsDataURL(file);
}

function deleteSpFile(fkey) {
    if (isParentView && originalFileKeys.has(fkey)) {
        alert('لا يمكن حذف هذا الملف بعد حفظه. يرجى مراجعة الإدارة للتعديل.');
        return;
    }
    if (confirm('هل تريد حذف هذا الملف؟')) {
        fileData[fkey] = { uploaded: false, name: '', size: 0, type: '', dataUrl: '', date: null };
        updateSpProgress();
        buildSpSections();
    }
}

function downloadSpFile(fkey) {
    const fd = fileData[fkey];
    if (!fd || !fd.dataUrl) return;
    const a = document.createElement('a');
    a.href = fd.dataUrl;
    a.download = fd.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

function handleSpDragOver(e, fkey) {
    e.preventDefault(); e.stopPropagation();
    const zone = document.getElementById('spDropzone_' + fkey);
    if (zone) zone.classList.add('drag-over');
}
function handleSpDragLeave(e, fkey) {
    e.preventDefault(); e.stopPropagation();
    const zone = document.getElementById('spDropzone_' + fkey);
    if (zone) zone.classList.remove('drag-over');
}
function handleSpDrop(e, fkey, fname) {
    e.preventDefault(); e.stopPropagation();
    const zone = document.getElementById('spDropzone_' + fkey);
    if (zone) zone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const fd = { uploaded: true, name: file.name, size: file.size, type: file.type, dataUrl: '', date: new Date() };
    const reader = new FileReader();
    reader.onloadend = function () {
        fd.dataUrl = reader.result;
        fileData[fkey] = fd;
        updateSpProgress();
        buildSpSections();
    };
    reader.readAsDataURL(file);
}

function openSpModal(fkey) {
    const fd = fileData[fkey];
    if (!fd || !fd.uploaded) return;
    currentModalFile = fkey;

    document.getElementById('spModalTitle').textContent = fd.name;
    document.getElementById('spModalMeta').textContent = spGetFileTypeLabel(fd.name) + ' • ' + spFormatFileSize(fd.size);

    const body = document.getElementById('spModalBody');
    if (fd.dataUrl && spIsImageFile(fd.name)) {
        body.innerHTML = '<img src="' + fd.dataUrl + '" alt="' + fd.name + '">';
    } else if (fd.dataUrl && spGetFileExtension(fd.name) === 'pdf') {
        body.innerHTML = '<iframe src="' + fd.dataUrl + '" style="width:100%;height:65vh;border:none;border-radius:8px"></iframe>';
    } else {
        body.innerHTML = '<div class="no-preview"><div class="file-type-icon ' + spGetFileTypeClass(fd.name) + '" style="width:80px;height:80px;border-radius:20px;margin:0 auto 16px;display:flex;align-items:center;justify-content:center">' + spGetFileTypeIcon(fd.name) + '</div><h3>' + fd.name + '</h3><p>' + spGetFileTypeLabel(fd.name) + ' • ' + spFormatFileSize(fd.size) + '</p><p style="margin-top:12px;color:#4a5568">لا يمكن عرض معاينة لهذا النوع من الملفات</p></div>';
    }

    let footerHtml = '';
    footerHtml += '<span class="modal-info-chip">' + spSvg('file', 12) + ' ' + spGetFileTypeLabel(fd.name) + '</span>';
    footerHtml += '<span class="modal-info-chip" style="direction:ltr">' + spFormatFileSize(fd.size) + '</span>';
    if (fd.date) footerHtml += '<span class="modal-info-chip">' + spSvg('calendar', 12) + ' ' + spFormatDate(fd.date) + '</span>';
    document.getElementById('spModalFooterInfo').innerHTML = footerHtml;

    document.getElementById('spFileModal').classList.add('active');
}

function closeSpModal() {
    document.getElementById('spFileModal').classList.remove('active');
    currentModalFile = null;
}

function closeSpModalOutside(e) {
    if (e.target === document.getElementById('spFileModal')) closeSpModal();
}

function downloadCurrentSpFile() {
    if (currentModalFile) downloadSpFile(currentModalFile);
}

function onSpFieldChange(key, val) {
    fieldData[key] = val;
    if (key === 'fullName') { var el = document.getElementById('spNameInput'); if (el) el.value = val; }
    if (key === 'schoolId') { var el = document.getElementById('spSchoolIdInput'); if (el) el.value = val; }
    if (key === 'phone') { var el = document.getElementById('spPhoneInput'); if (el) el.value = val; }
    if (key === 'fullAddress') { var el = document.getElementById('spAddressTagInput'); if (el) el.value = val; }
    updateSpProgress();
}

function toggleSpSection(idx) {
    if (openSections.has(idx)) openSections.delete(idx);
    else openSections.add(idx);
    var btn = document.getElementById('spSecBtn' + idx);
    var body = document.getElementById('spSecBody' + idx);
    if (btn) btn.classList.toggle('open');
    if (body) body.classList.toggle('show');
}

function uploadSpPhoto(e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onloadend = function () {
        document.getElementById('spPhotoImg').src = reader.result;
        document.getElementById('spPhotoImg').style.display = 'block';
        document.getElementById('spPhotoPlaceholder').style.display = 'none';
        fileData.photoUrl = reader.result;
    };
    reader.readAsDataURL(file);
}

function toggleSpMode() {
    editMode = !editMode;
    var btn = document.getElementById('toggleModeBtn');
    if (editMode) {
        btn.classList.remove('preview');
        btn.innerHTML = spSvg('eye', 16) + '<span>معاينة</span>';
        document.getElementById('spNameDisplay').style.display = 'none';
        document.getElementById('spNameEdit').style.display = 'block';
        document.querySelectorAll('#spHeaderTags input').forEach(function (i) { i.style.display = 'inline'; });
        document.querySelectorAll('#spHeaderTags span[id]').forEach(function (s) { if (s.id !== '') s.style.display = 'none'; });
        document.getElementById('spPhotoInput').style.display = 'block';
    } else {
        btn.classList.add('preview');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg><span>تعديل</span>';
        fieldData.fullName = document.getElementById('spNameInput').value;
        fieldData.schoolId = document.getElementById('spSchoolIdInput').value;
        fieldData.phone = document.getElementById('spPhoneInput').value;
        fieldData.fullAddress = document.getElementById('spAddressTagInput').value;
        document.getElementById('spNameText').textContent = fieldData.fullName || 'الاسم واللقب الكامل';
        document.getElementById('spNameDisplay').style.display = 'block';
        document.getElementById('spNameEdit').style.display = 'none';
        document.getElementById('spSchoolIdView').textContent = fieldData.schoolId || 'رقم التعريف المدرسي';
        document.getElementById('spPhoneView').textContent = fieldData.phone || 'رقم الهاتف';
        document.getElementById('spAddressTagView').textContent = fieldData.fullAddress || 'العنوان';
        document.querySelectorAll('#spHeaderTags input').forEach(function (i) { i.style.display = 'none'; });
        document.querySelectorAll('#spHeaderTags span[id]').forEach(function (s) { if (s.id !== '') s.style.display = 'inline'; });
        document.getElementById('spPhotoInput').style.display = 'none';
        openSections = new Set([0, 1, 2, 3, 4, 5]);
    }
    buildSpSections();
}

function updateSpProgress() {
    var nameVal = document.getElementById('spNameInput').value;
    if (nameVal) fieldData.fullName = nameVal;
    var sidVal = document.getElementById('spSchoolIdInput').value;
    if (sidVal) fieldData.schoolId = sidVal;
    var phVal = document.getElementById('spPhoneInput').value;
    if (phVal) fieldData.phone = phVal;
    var adVal = document.getElementById('spAddressTagInput').value;
    if (adVal) fieldData.fullAddress = adVal;

    var textFields = ['fullName', 'birthDate', 'birthPlace', 'gender', 'schoolId', 'fullAddress', 'phone', 'healthStatus',
        'guardianName', 'guardianRelation', 'guardianJob', 'guardianWorkplace', 'guardianPhone', 'guardianAddress'];
    var filled = 0;
    textFields.forEach(function (k) { if (fieldData[k] && fieldData[k].toString().trim()) filled++; });

    var totalFiles = 0, uploadedFiles = 0;
    sections.forEach(function (sec) {
        if (sec.files) sec.files.forEach(function (_, fi) {
            var fk = sec.id + '_' + fi;
            totalFiles++;
            if (fileData[fk] && fileData[fk].uploaded) uploadedFiles++;
        });
    });

    var total = textFields.length + totalFiles;
    var done = filled + uploadedFiles;
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const progTxt = document.getElementById('spProgressText');
    if (progTxt) {
        progTxt.textContent = done + '/' + total + ' عنصر مكتمل • ' + pct + '%';
    }

    var bar = document.getElementById('spProgressFill');
    if (bar) {
        bar.style.width = pct + '%';
        if (pct >= 100) bar.classList.add('complete');
        else bar.classList.remove('complete');
    }
}

async function saveSpData() {
    // In a real app we would POST this to API. Here we just show toast and save to state.
    fieldData.fullName = document.getElementById('spNameInput').value || fieldData.fullName;
    fieldData.schoolId = document.getElementById('spSchoolIdInput').value || fieldData.schoolId;
    fieldData.phone = document.getElementById('spPhoneInput').value || fieldData.phone;
    fieldData.fullAddress = document.getElementById('spAddressTagInput').value || fieldData.fullAddress;

    sections.forEach(function (sec) {
        if (sec.fields) sec.fields.forEach(function (f) {
            var el = document.getElementById('spField_' + f.key);
            if (el) fieldData[f.key] = el.value;
        });
    });

    document.getElementById('spNameInput').value = fieldData.fullName || '';
    document.getElementById('spSchoolIdInput').value = fieldData.schoolId || '';
    document.getElementById('spPhoneInput').value = fieldData.phone || '';
    document.getElementById('spAddressTagInput').value = fieldData.fullAddress || '';

    // Save to the mock server using /state logic representing the student's profile extensions.
    try {
        await fetch(`${API_URL}/state/studentProfile_${currentStudentId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                value: { fieldData, fileData }
            })
        });

        var toast = document.getElementById('spToast');
        if (toast) {
            toast.classList.remove('hidden');
            setTimeout(function () { toast.classList.add('hidden'); }, 3000);
        }

        editMode = true;
        toggleSpMode();
    } catch (err) {
        alert("فشل حفظ الملف: " + err.message);
    }
}

function closeStudentProfile() {
    document.getElementById('studentProfileOverlay').style.display = 'none';
    document.body.style.overflow = '';
}

async function openStudentProfile(studentId, isParent) {
    currentStudentId = studentId;
    isParentView = isParent;

    // reset maps
    fieldData = {};
    fileData = {};
    originalFieldKeys.clear();
    originalFileKeys.clear();
    openSections = new Set([0]);
    editMode = true; // start in edit mode

    // 1. Load data from the base student management record
    let studentBase = null;
    try {
        if (isParentView) {
            const user = JSON.parse(localStorage.getItem('currentUser'));
            const res = await fetch(`${API_URL}/parent/${user.id}/children`);
            const children = await res.json();
            studentBase = children.find(c => c.id == studentId || c.student_number == studentId);
        } else {
            const res = await fetch(`${API_URL}/admin/students`);
            const allStudents = await res.json();
            studentBase = allStudents.find(s => s.id == studentId || s.student_number == studentId);
            if (!studentBase && allStudents.length > 0) studentBase = allStudents.find(s => s.student_number == studentId);
        }
    } catch (e) { }

    // 2. Load extended profile data (files, other fields parent added)
    try {
        const pRes = await fetch(`${API_URL}/state/studentProfile_${studentId}`);
        if (pRes.ok) {
            const data = await pRes.json();
            if (data && data.value) {
                if (data.value.fieldData) {
                    fieldData = { ...data.value.fieldData };
                    for (const k in fieldData) {
                        if (fieldData[k] && fieldData[k].toString().trim() !== '') originalFieldKeys.add(k);
                    }
                }
                if (data.value.fileData) {
                    fileData = { ...data.value.fileData };
                    for (const k in fileData) {
                        if (fileData[k] && fileData[k].uploaded) originalFileKeys.add(k);
                    }
                }
            }
        }
    } catch (e) { }

    // Auto-fill from base data (read only for parent)
    if (studentBase) {
        fieldData.fullName = `${studentBase.first_name || ''} ${studentBase.last_name || ''}`;
        fieldData.schoolId = studentBase.student_number || '';
        fieldData.birthDate = studentBase.dob || '';
        fieldData.gender = studentBase.gender || '';
        fieldData.guardianName = studentBase.father_name || '';
        if (studentBase.address && !fieldData.fullAddress) fieldData.fullAddress = studentBase.address;
    } else {
        fieldData.fullName = fieldData.fullName || 'تلميذ غير محدد';
    }

    // Apply values to header
    document.getElementById('spNameInput').value = fieldData.fullName || '';
    document.getElementById('spNameText').textContent = fieldData.fullName || '';
    document.getElementById('spSchoolIdInput').value = fieldData.schoolId || '';
    document.getElementById('spSchoolIdView').textContent = fieldData.schoolId || 'رقم التعريف';
    document.getElementById('spPhoneInput').value = fieldData.phone || '';
    document.getElementById('spPhoneView').textContent = fieldData.phone || 'رقم الهاتف';
    document.getElementById('spAddressTagInput').value = fieldData.fullAddress || '';
    document.getElementById('spAddressTagView').textContent = fieldData.fullAddress || 'العنوان';

    if (isParentView) {
        document.getElementById('spPhoneInput').disabled = !!fieldData.phone;
        document.getElementById('spAddressTagInput').disabled = !!fieldData.fullAddress;
        document.getElementById('spNameInput').disabled = true;
        document.getElementById('spSchoolIdInput').disabled = true;
    } else {
        document.getElementById('spPhoneInput').disabled = false;
        document.getElementById('spAddressTagInput').disabled = false;
        document.getElementById('spNameInput').disabled = false;
        document.getElementById('spSchoolIdInput').disabled = false;
    }

    if (fileData.photoUrl) {
        document.getElementById('spPhotoImg').src = fileData.photoUrl;
        document.getElementById('spPhotoImg').style.display = 'block';
        document.getElementById('spPhotoPlaceholder').style.display = 'none';
    } else {
        document.getElementById('spPhotoImg').style.display = 'none';
        document.getElementById('spPhotoPlaceholder').style.display = 'flex';
    }

    // Determine mode 
    editMode = true; // Let them edit
    document.getElementById('toggleModeBtn').classList.remove('preview');
    document.getElementById('toggleModeBtn').innerHTML = spSvg('eye', 16) + '<span>معاينة</span>';
    document.getElementById('spNameDisplay').style.display = 'none';
    document.getElementById('spNameEdit').style.display = 'block';
    document.querySelectorAll('#spHeaderTags input').forEach(function (i) { i.style.display = 'inline'; });
    document.querySelectorAll('#spHeaderTags span[id]').forEach(function (s) { if (s.id !== '') s.style.display = 'none'; });
    if (isParentView && fileData.photoUrl) {
        document.getElementById('spPhotoInput').style.display = 'none';
    } else {
        document.getElementById('spPhotoInput').style.display = 'block';
    }

    buildSpSections();
    updateSpProgress();

    // Show Overlay
    document.getElementById('studentProfileOverlay').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function initStudentProfileModal() {
    const html = `
    <div id="studentProfileOverlay">
        <button class="close-overlay-btn" onclick="closeStudentProfile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
        <div class="float-btns" id="spFloatBtns">
            <button class="float-btn mode" id="toggleModeBtn" onclick="toggleSpMode()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <span>معاينة</span>
            </button>
            <button class="float-btn print-btn" onclick="window.print()">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                <span>طباعة</span>
            </button>
        </div>

        <div class="sp-toast hidden" id="spToast">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>
            <span>تم حفظ البيانات بنجاح!</span>
        </div>

        <div class="file-modal-overlay" id="spFileModal" onclick="closeSpModalOutside(event)">
            <div class="file-modal">
                <div class="file-modal-header">
                <div>
                    <div class="modal-title" id="spModalTitle">اسم الملف</div>
                    <div class="modal-meta" id="spModalMeta">معلومات الملف</div>
                </div>
                <button class="file-modal-close" onclick="closeSpModal()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
                </div>
                <div class="file-modal-body" id="spModalBody"></div>
                <div class="file-modal-footer">
                <div class="modal-footer-info" id="spModalFooterInfo"></div>
                <button class="modal-download-btn" id="spModalDownloadBtn" onclick="downloadCurrentSpFile()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
                    تحميل
                </button>
                </div>
            </div>
        </div>

        <div class="cv-wrap">
            <div class="cv-header">
                <div class="header-dots"></div>
                <div class="header-content">
                <div class="photo-box" id="spPhotoBox">
                    <div class="photo-placeholder" id="spPhotoPlaceholder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    <span>صورة شخصية</span>
                    </div>
                    <img id="spPhotoImg" src="" alt="" style="display:none;width:100%;height:100%;object-fit:cover">
                    <input type="file" accept="image/*" onchange="uploadSpPhoto(event)" id="spPhotoInput">
                    <div class="photo-dot"></div>
                </div>
                <div class="header-info">
                    <div id="spNameDisplay"><h1 id="spNameText">الاسم واللقب الكامل</h1></div>
                    <div id="spNameEdit" style="display:none"><input class="edit-name" id="spNameInput" placeholder="الاسم واللقب الكامل" oninput="onSpFieldChange('fullName', this.value)" disabled></div>
                    <div class="header-badge">📋 استمارة تسجيل تلميذ</div>
                    <div class="header-tags" id="spHeaderTags">
                    <div class="header-tag">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 10 3 12 0v-5"/></svg>
                        <span id="spSchoolIdView">رقم التعريف المدرسي</span>
                        <input id="spSchoolIdInput" placeholder="رقم التعريف المدرسي" style="display:none" oninput="onSpFieldChange('schoolId', this.value)" disabled>
                    </div>
                    <div class="header-tag">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        <span id="spPhoneView">رقم الهاتف</span>
                        <input id="spPhoneInput" placeholder="رقم الهاتف" style="display:none" oninput="onSpFieldChange('phone', this.value)">
                    </div>
                    <div class="header-tag">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        <span id="spAddressTagView">العنوان</span>
                        <input id="spAddressTagInput" placeholder="العنوان" style="display:none" oninput="onSpFieldChange('fullAddress', this.value)">
                    </div>
                    </div>
                </div>
                </div>
                <div class="gold-line"></div>
            </div>

            <div class="progress-wrap">
                <div class="progress-info">
                <span>نسبة إنجاز الملف</span>
                <span id="spProgressText">0/29 عنصر مكتمل • 0%</span>
                </div>
                <div class="progress-bar-bg">
                <div class="progress-bar-fill" id="spProgressFill" style="width:0%"></div>
                </div>
            </div>

            <div class="sections-area" id="spSectionsArea"></div>
        </div>
    </div>
    `;

    document.body.insertAdjacentHTML('beforeend', html);
}

document.addEventListener('DOMContentLoaded', initStudentProfileModal);
