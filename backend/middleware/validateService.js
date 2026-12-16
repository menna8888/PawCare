// Member 6: ملف الـ validation الخاص بالخدمات (منفصل عن كود Member 2).
// - validateServiceId : يتأكد إن الـ :id في الرابط شكله صحيح (24 حرف hex) وإلا يرجّع 400
// - validateServiceBody(isUpdate) : يتأكد من البيانات المرسلة ويرجّع 400 لو فيها مشكلة
//
// الحقول: name, category, description, price, duration (بالدقائق), image, available
const ID_PATTERN = /^[a-f\d]{24}$/i;

function validateServiceId(req, res, next) {
    if (!ID_PATTERN.test(String(req.params.id || ''))) {
        return res.status(400).json({ message: 'Invalid service id' });
    }
    next();
}

function toBoolean(value) {
    if (typeof value === 'boolean') return value;
    if (value === 'true') return true;
    if (value === 'false') return false;
    return null;
}

// isUpdate = false (POST): كل الحقول الأساسية مطلوبة
// isUpdate = true  (PUT) : نتحقق بس من الحقول المرسلة، بشرط يتبعت حقل واحد على الأقل
function validateServiceBody(isUpdate = false) {
    return function (req, res, next) {
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const clean = {};
        const errors = [];
        const has = (key) => body[key] !== undefined;

        // Text fields must really be text (otherwise {"a":1} would be saved as "[object Object]")
        for (const key of ['name', 'category', 'description']) {
            if (has(key) && typeof body[key] !== 'string') errors.push(`${key[0].toUpperCase()}${key.slice(1)} must be text`);
        }
        if (has('image') && typeof body.image !== 'string') errors.push('Image must be text');
        if (errors.length) return res.status(400).json({ message: errors[0], errors });

        // ---- name ----
        if (has('name') || !isUpdate) {
            const name = String(body.name ?? '').trim();
            if (!name) errors.push('Name is required');
            else if (name.length < 2 || name.length > 80) errors.push('Name must be between 2 and 80 characters');
            else clean.name = name;
        }

        // ---- category ----
        if (has('category') || !isUpdate) {
            const category = String(body.category ?? '').trim();
            if (!category) errors.push('Category is required');
            else if (category.length > 50) errors.push('Category must be 50 characters or fewer');
            else clean.category = category;
        }

        // ---- description ----
        if (has('description') || !isUpdate) {
            const description = String(body.description ?? '').trim();
            if (!description) errors.push('Description is required');
            else if (description.length > 1000) errors.push('Description must be 1000 characters or fewer');
            else clean.description = description;
        }

        // ---- price ----
        if (has('price') || !isUpdate) {
            const raw = body.price;
            const price = typeof raw === 'string' ? (raw.trim() === '' ? NaN : Number(raw)) : raw;
            if (raw === undefined || raw === null || raw === '') errors.push('Price is required');
            else if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) errors.push('Price must be a number greater than 0');
            else clean.price = price;
        }

        // ---- duration (دقائق) ----
        if (has('duration') || !isUpdate) {
            const raw = body.duration;
            const duration = typeof raw === 'string' ? (raw.trim() === '' ? NaN : Number(raw)) : raw;
            if (raw === undefined || raw === null || raw === '') errors.push('Duration is required');
            else if (typeof duration !== 'number' || !Number.isInteger(duration) || duration < 5 || duration > 600) errors.push('Duration must be a whole number of minutes between 5 and 600');
            else clean.duration = duration;
        }

        // ---- image (اختياري) ----
        if (has('image')) {
            const image = String(body.image ?? '').trim();
            if (image.length > 300) errors.push('Image path must be 300 characters or fewer');
            else clean.image = image;
        }

        // ---- available (اختياري) ----
        if (has('available')) {
            const available = toBoolean(body.available);
            if (available === null) errors.push('Available must be true or false');
            else clean.available = available;
        }

        if (isUpdate && errors.length === 0 && Object.keys(clean).length === 0) {
            errors.push('Send at least one valid field to update');
        }

        if (errors.length) {
            return res.status(400).json({ message: errors[0], errors });
        }

        // نكمل بالبيانات النضيفة بس (أي حقل غريب بيتشال)
        req.body = clean;
        next();
    };
}

module.exports = { validateServiceId, validateServiceBody };
