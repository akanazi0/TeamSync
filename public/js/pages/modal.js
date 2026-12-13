import { $, formData } from '../ui.js';
export class Modal {
    constructor() {
        this.dialog = $('#modal');
        $('#close-modal').addEventListener('click', () => this.close());
    }
    open(title, body) {
        $('#modal-title').textContent = title;
        $('#modal-body').innerHTML = body;
        if (!this.dialog.open)
            this.dialog.showModal();
    }
    close() {
        this.dialog.close();
    }
    bind(selector, handler) {
        const f = $(selector);
        if (!f)
            return;
        f.addEventListener('submit', async (e) => {
            e.preventDefault();
            const b = e.submitter;
            if (b)
                b.disabled = true;
            try {
                await handler(formData(f), f);
            }
            catch (err) {
                const error = f.querySelector('.error');
                if (error)
                    error.textContent = err.message;
                else
                    throw err;
            }
            finally {
                if (b)
                    b.disabled = false;
            }
        });
    }
}
